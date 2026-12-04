<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div>
            <h3>选题雷达</h3>
            <p>来源先入库，评分与路线由确定性特征生成；冻结快照后人工改判不覆盖旧快照。</p>
          </div>
          <div class="actions">
            <el-button v-hasPermi="['heron:topic:add']" type="primary" plain icon="Plus" @click="ingestVisible = true">接入主题</el-button>
            <el-button v-hasPermi="['heron:topic:decide']" icon="Camera" @click="createSnapshot">冻结快照</el-button>
            <el-button icon="Refresh" circle @click="loadTopics" />
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="topics" border>
        <el-table-column label="主题" min-width="260">
          <template #default="{ row }">
            <div class="title">{{ row.title }}</div>
            <div class="muted mono">{{ row.canonicalKey }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="题材" width="120" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="首次/最近出现" min-width="190">
          <template #default="{ row }">
            <div>{{ timeText(row.firstSeenAt) }}</div>
            <div class="muted">{{ timeText(row.lastSeenAt) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center">
          <template #default="{ row }">
            <el-button v-hasPermi="['heron:topic:decide']" link type="primary" @click="openDecision(row)">改判</el-button>
            <el-button v-hasPermi="['heron:topic:reserve']" link type="primary" @click="openClaim(row)">认领</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="loadTopics" />
    </el-card>

    <el-card shadow="hover" class="mt-3">
      <template #header><h3>最近快照</h3></template>
      <el-table :data="snapshots" border>
        <el-table-column type="expand">
          <template #default="{ row }">
            <el-table :data="row.items || []" size="small" border>
              <el-table-column prop="topicId" label="主题 ID" width="180" />
              <el-table-column prop="score" label="分数" width="90" />
              <el-table-column prop="decision" label="建议" width="110" />
              <el-table-column prop="angle" label="角度" min-width="220" />
              <el-table-column prop="readerPromise" label="读者承诺" min-width="220" />
              <el-table-column prop="riskFlags" label="风险" min-width="180" />
            </el-table>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="快照 ID" width="190" />
        <el-table-column prop="snapshotHash" label="哈希" min-width="220" />
        <el-table-column prop="parentSnapshotId" label="父快照" width="190" />
        <el-table-column prop="status" label="状态" width="110" />
        <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.createdAt) }}</template></el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="ingestVisible" title="接入主题" width="640px">
      <el-form :model="ingestForm" label-width="90px">
        <el-form-item label="标题"><el-input v-model="ingestForm.title" maxlength="300" /></el-form-item>
        <el-form-item label="题材"><el-input v-model="ingestForm.category" maxlength="64" /></el-form-item>
        <el-form-item label="来源类型"><el-input v-model="ingestForm.sourceType" placeholder="HOT / RSS / KNOWLEDGE / DATA" /></el-form-item>
        <el-form-item label="来源条目"><el-input v-model="ingestForm.sourceItemId" /></el-form-item>
        <el-form-item label="来源链接"><el-input v-model="ingestForm.url" /></el-form-item>
        <el-form-item label="发布方"><el-input v-model="ingestForm.publisher" /></el-form-item>
        <el-form-item label="热度"><el-input-number v-model="ingestForm.heat" :min="0" :precision="2" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="ingestVisible = false">取消</el-button><el-button type="primary" @click="submitIngest">写入</el-button></template>
    </el-dialog>

    <el-dialog v-model="decisionVisible" title="人工改判" width="560px">
      <el-form :model="decisionForm" label-width="90px">
        <el-form-item label="快照 ID"><el-input v-model="decisionForm.snapshotId" /></el-form-item>
        <el-form-item label="决策"><el-select v-model="decisionForm.decision"><el-option v-for="d in ['ARTICLE','VIDEO','HOLD','REJECT']" :key="d" :label="d" :value="d" /></el-select></el-form-item>
        <el-form-item label="角度"><el-input v-model="decisionForm.angle" maxlength="500" /></el-form-item>
        <el-form-item label="原因"><el-input v-model="decisionForm.reason" type="textarea" :rows="3" maxlength="1000" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="decisionVisible = false">取消</el-button><el-button type="primary" @click="submitDecision">生成派生快照</el-button></template>
    </el-dialog>

    <el-dialog v-model="claimVisible" title="主题认领" width="520px">
      <el-form :model="claimForm" label-width="90px">
        <el-form-item label="产品线"><el-input v-model="claimForm.line" placeholder="ARTICLE" /></el-form-item>
        <el-form-item label="账号"><el-input v-model="claimForm.accountId" placeholder="toutiao-main" /></el-form-item>
        <el-form-item label="角度"><el-input v-model="claimForm.angle" maxlength="500" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="claimVisible = false">取消</el-button><el-button type="primary" @click="submitClaim">唯一认领</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronTopicRadar" lang="ts">
import { pageTopics, ingestTopic, createTopicSnapshot, listTopicSnapshots, decideTopic, claimTopic } from '@/api/heron/article';
import type { ArticlePageQuery, Topic, TopicSnapshot } from '@/api/heron/article/types';
import { utcText } from '../../heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const loading = ref(false);
const total = ref(0);
const topics = ref<Topic[]>([]);
const snapshots = ref<TopicSnapshot[]>([]);
const queryParams = reactive<ArticlePageQuery>({ pageNum: 1, pageSize: 10 });
const ingestVisible = ref(false);
const decisionVisible = ref(false);
const claimVisible = ref(false);
const ingestForm = reactive<Record<string, any>>({ title: '', category: '', sourceType: 'HOT', sourceItemId: '', url: '', publisher: '', heat: 0 });
const decisionForm = reactive<Record<string, any>>({ snapshotId: '', decision: 'ARTICLE', angle: '', reason: '' });
const claimForm = reactive<Record<string, any>>({ line: 'ARTICLE', accountId: '', angle: '' });
const activeTopicId = ref<string | number>('');

const loadTopics = async () => {
  loading.value = true;
  try {
    const res = await pageTopics(queryParams);
    topics.value = res.data?.rows || [];
    total.value = res.data?.total || 0;
  } finally {
    loading.value = false;
  }
};

const loadSnapshots = async () => {
  const res = await listTopicSnapshots(20);
  snapshots.value = res.data || [];
};

const createSnapshot = async () => {
  const res = await createTopicSnapshot({ limit: 20 });
  snapshots.value.unshift(res.data);
  modal.msgSuccess('快照已冻结');
};

const submitIngest = async () => {
  if (!ingestForm.title) return modal.msgWarning('标题不能为空');
  await ingestTopic({ ...ingestForm });
  ingestVisible.value = false;
  modal.msgSuccess('来源条目已写入');
  await loadTopics();
};

const openDecision = (row: Topic) => {
  activeTopicId.value = row.id;
  decisionForm.snapshotId = snapshots.value[0]?.id || '';
  decisionForm.reason = '';
  decisionVisible.value = true;
};

const submitDecision = async () => {
  if (!decisionForm.snapshotId) return modal.msgWarning('请先冻结快照并填写快照 ID');
  const res = await decideTopic(activeTopicId.value, { ...decisionForm, snapshotId: decisionForm.snapshotId });
  decisionVisible.value = false;
  snapshots.value.unshift(res.data);
  modal.msgSuccess('派生快照已生成');
};

const openClaim = (row: Topic) => {
  activeTopicId.value = row.id;
  claimForm.angle = `${row.title}｜可核验的新角度`;
  claimVisible.value = true;
};

const submitClaim = async () => {
  if (!claimForm.accountId) return modal.msgWarning('账号不能为空');
  await claimTopic(activeTopicId.value, { ...claimForm });
  claimVisible.value = false;
  modal.msgSuccess('认领成功');
};

onMounted(() => {
  loadTopics();
  loadSnapshots();
});
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.title { font-weight: 600; }
.muted { color: #6b7280; font-size: 12px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.mt-3 { margin-top: 12px; }
</style>
