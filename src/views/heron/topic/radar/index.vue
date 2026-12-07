<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div>
            <h3>选题雷达</h3>
            <p>来源、信号、评分解释和快照都可回看；生产只能从具体 SnapshotDecision 认领，不再手填快照 ID。</p>
          </div>
          <div class="actions">
            <el-button v-hasPermi="['heron:topic:add']" type="primary" plain icon="Plus" @click="ingestVisible = true">接入主题</el-button>
            <el-button v-hasPermi="['heron:topic:decide']" icon="Camera" @click="createSnapshot">冻结快照</el-button>
            <el-button icon="Refresh" circle @click="loadAll" />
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
            <el-button v-hasPermi="['heron:topic:decide']" link type="primary" @click="openManual(row as Topic)">人工改判</el-button>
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
              <el-table-column prop="topicTitle" label="主题" min-width="220" />
              <el-table-column prop="item.score" label="分数" width="90" />
              <el-table-column prop="item.decision" label="建议" width="100" />
              <el-table-column prop="item.angle" label="角度" min-width="220" show-overflow-tooltip />
              <el-table-column prop="item.readerPromise" label="读者承诺" min-width="240" show-overflow-tooltip />
              <el-table-column prop="item.riskFlags" label="风险" min-width="160" />
              <el-table-column label="操作" width="140" align="center">
                <template #default="{ row: itemRow }">
                  <el-button v-hasPermi="['heron:topic:decide']" link type="primary" @click="openDecide(row.snapshot, itemRow as TopicSnapshotItem)">生成决策</el-button>
                </template>
              </el-table-column>
            </el-table>
          </template>
        </el-table-column>
        <el-table-column label="快照 ID" width="200"><template #default="{ row }">{{ row.snapshot.id }}</template></el-table-column>
        <el-table-column label="哈希" min-width="220"><template #default="{ row }">{{ short(row.snapshot.snapshotHash) }}</template></el-table-column>
        <el-table-column label="项数" width="80"><template #default="{ row }">{{ row.snapshot.itemCount }}</template></el-table-column>
        <el-table-column label="算法" width="140"><template #default="{ row }">{{ row.snapshot.strategyVersion }}</template></el-table-column>
        <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.snapshot.createdAt) }}</template></el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="selectSnapshot(row.snapshot.id)">查看决策</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="hover" class="mt-3">
      <template #header>
        <div class="toolbar">
          <h3>SnapshotDecision</h3>
          <div class="muted">当前快照：{{ activeSnapshotId || '未选择' }}</div>
        </div>
      </template>
      <el-empty v-if="!activeSnapshotId" description="在快照行点“查看决策”" />
      <el-table v-else v-loading="decisionLoading" :data="decisions" border>
        <el-table-column prop="line" label="产品线" width="100" />
        <el-table-column prop="accountId" label="账号" width="150" />
        <el-table-column prop="decision" label="决策" width="110" />
        <el-table-column prop="score" label="分数" width="90" />
        <el-table-column prop="angle" label="角度" min-width="240" show-overflow-tooltip />
        <el-table-column prop="angleHash" label="角度哈希" width="180"><template #default="{ row }">{{ short(row.angleHash) }}</template></el-table-column>
        <el-table-column label="操作" width="260" align="center">
          <template #default="{ row }">
            <el-button v-hasPermi="['heron:topic:reserve', 'heron:articleProject:generate']" link type="primary" :disabled="row.decision !== 'ELIGIBLE'" @click="openLaunch(row as TopicDecision)">启动图文 V3</el-button>
          </template>
        </el-table-column>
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

    <el-dialog v-model="manualVisible" title="人工改判（生成派生快照）" width="560px">
      <el-form :model="manualForm" label-width="90px">
        <el-form-item label="快照"><el-input v-model="manualForm.snapshotId" disabled /></el-form-item>
        <el-form-item label="决策"><el-select v-model="manualForm.decision"><el-option v-for="d in ['ARTICLE','VIDEO','HOLD','REJECT']" :key="d" :label="d" :value="d" /></el-select></el-form-item>
        <el-form-item label="角度"><el-input v-model="manualForm.angle" maxlength="500" /></el-form-item>
        <el-form-item label="原因"><el-input v-model="manualForm.reason" type="textarea" :rows="3" maxlength="1000" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="manualVisible = false">取消</el-button><el-button type="primary" @click="submitManual">生成派生快照</el-button></template>
    </el-dialog>

    <el-dialog v-model="decideVisible" title="生成 SnapshotDecision" width="560px">
      <el-form :model="decideForm" label-width="90px">
        <el-form-item label="主题"><el-input :model-value="decideForm.topicTitle" disabled /></el-form-item>
        <el-form-item label="产品线"><el-select v-model="decideForm.line"><el-option label="ARTICLE" value="ARTICLE" /><el-option label="VIDEO" value="VIDEO" /></el-select></el-form-item>
        <el-form-item label="账号"><el-input v-model="decideForm.accountId" placeholder="toutiao-main" /></el-form-item>
        <el-form-item label="角度"><el-input v-model="decideForm.angle" maxlength="500" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="decideVisible = false">取消</el-button><el-button type="primary" @click="submitDecide">冻结决策</el-button></template>
    </el-dialog>

    <el-dialog v-model="launchVisible" title="从 Decision 启动图文 V3" width="620px">
      <el-form :model="launchForm" label-width="100px">
        <el-form-item label="决策"><el-input :model-value="`${launchForm.line} / ${launchForm.accountId} / ${launchForm.decision}`" disabled /></el-form-item>
        <el-form-item label="标题"><el-input v-model="launchForm.title" maxlength="300" /></el-form-item>
        <el-form-item label="正文 URL"><el-input v-model="launchForm.url" placeholder="https://" /></el-form-item>
        <el-form-item label="正文选择器"><el-input v-model="launchForm.selector" placeholder="article .content" /></el-form-item>
        <el-form-item label="来源 ID"><el-input-number v-model="launchForm.sourceId" :min="0" /></el-form-item>
        <el-form-item label="模型提供方"><el-input v-model="launchForm.provider" placeholder="可空" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="launchVisible = false">取消</el-button><el-button type="primary" @click="submitLaunch">认领并启动</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronTopicRadar" lang="ts">
import {
  createTopicSnapshot, decideSnapshotItem, ingestTopic, launchArticleFromDecision,
  listSnapshotDecisions, listTopicSnapshots, manualDecision, pageTopics
} from '@/api/heron/topic';
import type {
  ArticleLaunchCommand, Topic, TopicDecision, TopicPageQuery, TopicSnapshotItem, TopicSnapshotRow, TopicSnapshotView
} from '@/api/heron/topic/types';
import { utcText } from '../../heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const short = (value?: string) => (value ? `${value.slice(0, 10)}…${value.slice(-6)}` : '-');
const loading = ref(false);
const decisionLoading = ref(false);
const total = ref(0);
const topics = ref<Topic[]>([]);
const snapshots = ref<TopicSnapshotView[]>([]);
const decisions = ref<TopicDecision[]>([]);
const activeSnapshotId = ref<string>('');
const queryParams = reactive<TopicPageQuery>({ pageNum: 1, pageSize: 10 });
const ingestVisible = ref(false);
const manualVisible = ref(false);
const decideVisible = ref(false);
const launchVisible = ref(false);

const ingestForm = reactive<Record<string, any>>({ title: '', category: '', sourceType: 'HOT', sourceItemId: '', url: '', publisher: '', heat: 0 });
const manualForm = reactive<Record<string, any>>({ topicId: '', snapshotId: '', decision: 'ARTICLE', angle: '', reason: '' });
const decideForm = reactive<Record<string, any>>({ snapshotId: '', itemId: '', topicTitle: '', line: 'ARTICLE', accountId: '', angle: '' });
const launchForm = reactive<Record<string, any>>({ decisionId: '', line: '', accountId: '', decision: '', title: '', url: '', selector: '', sourceId: 0, provider: '' });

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
  if (!activeSnapshotId.value && snapshots.value.length) await selectSnapshot(snapshots.value[0].snapshot.id);
};

const loadAll = async () => {
  await Promise.all([loadTopics(), loadSnapshots()]);
  if (activeSnapshotId.value) await loadDecisions(activeSnapshotId.value);
};

const selectSnapshot = async (snapshotId: string | number) => {
  activeSnapshotId.value = String(snapshotId);
  await loadDecisions(activeSnapshotId.value);
};

const loadDecisions = async (snapshotId: string) => {
  decisionLoading.value = true;
  try {
    const res = await listSnapshotDecisions(snapshotId);
    decisions.value = res.data || [];
  } finally {
    decisionLoading.value = false;
  }
};

const createSnapshot = async () => {
  const res = await createTopicSnapshot({ limit: 20 });
  snapshots.value.unshift(res.data);
  activeSnapshotId.value = res.data.snapshot.id;
  await loadDecisions(activeSnapshotId.value);
  modal.msgSuccess('快照已冻结');
};

const submitIngest = async () => {
  if (!ingestForm.title) return modal.msgWarning('标题不能为空');
  await ingestTopic({ ...ingestForm });
  ingestVisible.value = false;
  modal.msgSuccess('来源条目已写入');
  await loadTopics();
};

const openManual = (row: Topic) => {
  manualForm.topicId = String(row.id);
  manualForm.snapshotId = activeSnapshotId.value || snapshots.value[0]?.snapshot.id || '';
  manualForm.angle = row.title;
  manualForm.reason = '';
  manualVisible.value = true;
};

const submitManual = async () => {
  if (!manualForm.snapshotId) return modal.msgWarning('请先冻结快照');
  const res = await manualDecision(manualForm.topicId, {
    snapshotId: manualForm.snapshotId, decision: manualForm.decision,
    angle: manualForm.angle, reason: manualForm.reason
  });
  manualVisible.value = false;
  await loadSnapshots();
  await selectSnapshot(res.data.snapshot.id);
  modal.msgSuccess('派生快照已生成');
};

const openDecide = (snapshot: TopicSnapshotRow, itemView: TopicSnapshotItem) => {
  decideForm.snapshotId = String(snapshot.id);
  decideForm.itemId = String(itemView.item.id);
  decideForm.topicTitle = itemView.topicTitle;
  decideForm.line = itemView.item.decision === 'VIDEO' ? 'VIDEO' : 'ARTICLE';
  decideForm.accountId = '';
  decideForm.angle = itemView.item.angle || itemView.topicTitle;
  decideVisible.value = true;
};

const submitDecide = async () => {
  if (!decideForm.accountId) return modal.msgWarning('账号不能为空');
  await decideSnapshotItem(decideForm.snapshotId, decideForm.itemId, {
    line: decideForm.line, accountId: decideForm.accountId, angle: decideForm.angle
  });
  decideVisible.value = false;
  await loadDecisions(decideForm.snapshotId);
  modal.msgSuccess('SnapshotDecision 已冻结');
};

const openLaunch = (row: TopicDecision) => {
  launchForm.decisionId = String(row.id);
  launchForm.line = row.line;
  launchForm.accountId = row.accountId;
  launchForm.decision = row.decision;
  launchForm.title = '';
  launchForm.url = '';
  launchForm.selector = '';
  launchForm.sourceId = 0;
  launchForm.provider = '';
  launchVisible.value = true;
};

const submitLaunch = async () => {
  if (!launchForm.url.startsWith('https://')) return modal.msgWarning('正文 URL 必须是 HTTPS');
  if (!launchForm.selector) return modal.msgWarning('正文选择器不能为空');
  const command: ArticleLaunchCommand = {
    title: launchForm.title || undefined,
    url: launchForm.url,
    selector: launchForm.selector,
    sourceId: launchForm.sourceId || undefined,
    accountId: launchForm.accountId,
    provider: launchForm.provider || undefined
  };
  const res = await launchArticleFromDecision(launchForm.decisionId, command);
  launchVisible.value = false;
  modal.msgSuccess(`已启动 Run ${res.data.runId}，项目 ${res.data.projectId}`);
};

onMounted(loadAll);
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
