<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div>
            <h3>选题雷达</h3>
            <p>选定主题生成快照，查看两条生产线的选题建议。确认账号和角度后，从冻结决策启动生产。</p>
          </div>
          <div class="actions">
            <el-button v-hasPermi="['heron:topic:add']" type="primary" plain icon="Plus" @click="ingestVisible = true">接入主题</el-button>
            <el-button v-hasPermi="['heron:topic:decide']" icon="Camera" :loading="freezing" @click="createSnapshot()">冻结快照</el-button>
            <el-button icon="Refresh" circle aria-label="刷新选题" @click="loadAll" />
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
            <el-button v-hasPermi="['heron:topic:decide']" link type="primary" :disabled="freezing || row.status !== 'ACTIVE'" @click="createSnapshot(row.id)">评估此题</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="loadTopics" />
    </el-card>

    <el-card shadow="hover" class="mt-3">
      <template #header><h3>最近快照</h3></template>
      <el-table :data="snapshots" row-key="id" border @expand-change="onExpand">
        <el-table-column type="expand">
          <template #default="{ row }">
            <el-table v-loading="loadingItems.has(row.id)" :data="snapshotItems.get(row.id) || []" size="small" border
              :empty-text="snapshotItems.has(row.id) ? '本次没有符合条件的选题' : '收起后重新展开以加载快照'">
              <el-table-column prop="topicTitle" label="主题" min-width="220" />
              <el-table-column prop="item.score" label="分数" width="90" />
              <el-table-column prop="item.decision" label="建议" width="100" />
              <el-table-column prop="item.angle" label="角度" min-width="220" show-overflow-tooltip />
              <el-table-column prop="item.readerPromise" label="读者承诺" min-width="240" show-overflow-tooltip />
              <el-table-column prop="item.riskFlags" label="风险" min-width="160" />
              <el-table-column label="操作" width="185" align="center">
                <template #default="{ row: itemRow }">
                  <el-button v-hasPermi="['heron:topic:decide']" link type="primary" @click="openDecide(row as TopicSnapshotRow, itemRow as TopicSnapshotItem)">生成决策</el-button>
                  <el-button v-hasPermi="['heron:topic:decide']" link type="primary" @click="openManual(row as TopicSnapshotRow, itemRow as TopicSnapshotItem)">人工改判</el-button>
                </template>
              </el-table-column>
            </el-table>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="快照 ID" width="200" />
        <el-table-column label="哈希" min-width="220"><template #default="{ row }">{{ short(row.snapshotHash) }}</template></el-table-column>
        <el-table-column prop="itemCount" label="项数" width="80" />
        <el-table-column prop="strategyVersion" label="算法" width="140" />
        <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.createdAt) }}</template></el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="loadDecisions(row.id)">查看决策</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="hover" class="mt-3">
      <template #header>
        <div class="toolbar">
          <h3>冻结决策</h3>
          <div class="muted">当前快照：{{ activeSnapshotId || '未选择' }}</div>
        </div>
      </template>
      <el-empty v-if="!activeSnapshotId" description="在快照行点“查看决策”" />
      <el-table v-else v-loading="decisionLoading" :data="decisions" border>
        <el-table-column type="expand">
          <template #default="{ row }">
            <dl class="decision-detail">
              <dt>读者收获</dt><dd>{{ row.readerPromise || '未记录' }}</dd>
              <dt>风险说明</dt><dd>{{ row.riskFlags && row.riskFlags !== '[]' ? row.riskFlags : '未记录' }}</dd>
              <dt>决策依据</dt><dd>{{ decisionReason(row as TopicDecision) || '未记录' }}</dd>
              <dt>决策编号</dt><dd>{{ row.id }}</dd>
            </dl>
          </template>
        </el-table-column>
        <el-table-column label="产品线 / 来源" width="150">
          <template #default="{ row }">
            <div>{{ row.line === 'ARTICLE' ? '图文' : row.line === 'VIDEO' ? 'Vibe 视频' : row.line }}</div>
            <span class="muted">{{ row.sourceType || '来源见冻结快照' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="accountId" label="账号" width="150" />
        <el-table-column label="决策" min-width="150">
          <template #default="{ row }">
            <div>{{ verdicts[row.decision] || row.decision }}</div>
            <span v-if="row.decision !== 'ELIGIBLE'" class="muted">{{ decisionReason(row as TopicDecision) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="score" label="分数" width="90" />
        <el-table-column prop="angle" label="角度" min-width="240" show-overflow-tooltip />
        <el-table-column prop="angleHash" label="角度哈希" width="180"><template #default="{ row }">{{ short(row.angleHash) }}</template></el-table-column>
        <el-table-column label="操作" width="260" align="center">
          <template #default="{ row }">
            <el-button
              v-if="row.line === 'VIDEO' && checkPermi(['heron:topic:reserve']) && checkPermi(['heron:newsWork:review'])"
              link type="primary"
              :loading="launchingId === String(row.id)" :disabled="row.decision !== 'ELIGIBLE' || !!launchingId"
              @click="openVideo(row as TopicDecision)"
            >启动 Vibe</el-button>
            <el-button
              v-if="row.line === 'ARTICLE' && checkPermi(['heron:topic:reserve']) && checkPermi(['heron:articleProject:generate'])"
              link type="primary"
              :disabled="row.decision !== 'ELIGIBLE' || !!launchingId"
              @click="openArticle(row as TopicDecision)"
            >配置图文生产</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <ArticleRunDialog v-model="articleVisible" :decision="articleDecision" @launched="openArticleRun" />

    <el-dialog v-model="vibeVisible" title="启动 Vibe 视频" width="min(92vw, 560px)" append-to-body>
      <el-descriptions v-if="vibeDecision" :column="1" border size="small">
        <el-descriptions-item label="冻结决策">{{ vibeDecision.accountId }} · {{ vibeDecision.angle || vibeDecision.id }}</el-descriptions-item>
        <el-descriptions-item label="来源类型">{{ vibeDecision.sourceType || '见冻结快照' }}</el-descriptions-item>
      </el-descriptions>
      <el-form label-width="90px" class="vibe-form">
        <el-form-item label="视频题材">
          <el-select v-model="vibeGenre" placeholder="按冻结来源类型自动路由">
            <el-option value="" label="自动（按冻结来源类型路由）" />
            <el-option v-for="item in vibeGenres" :key="item.value" :value="item.value" :label="item.label" />
          </el-select>
          <p class="muted">来源类型决定证据形态：新闻→NEWS_EXPLAINER、数据集→DATA_BOARD、趋势→TREND_INSIGHT、知识包→KNOWLEDGE_EXPLAINER；人工指定题材必须与来源类型自洽。</p>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="!!launchingId" @click="vibeVisible = false">取消</el-button>
        <el-button type="primary" :loading="!!launchingId" @click="confirmLaunchVideo">启动生产</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="ingestVisible" title="接入主题" width="min(92vw, 640px)">
      <el-form :model="ingestForm" label-width="90px">
        <el-form-item label="标题" required><el-input v-model.trim="ingestForm.title" maxlength="300" /></el-form-item>
        <el-form-item label="题材"><el-input v-model="ingestForm.category" maxlength="64" /></el-form-item>
        <el-form-item label="来源类型">
          <el-select v-model="ingestForm.sourceType" filterable allow-create>
            <el-option v-for="(label, id) in sources" :key="id" :label="label" :value="id" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源条目">
          <el-input v-model.trim="ingestForm.sourceItemId" maxlength="191" placeholder="原条目编号、数据集键或知识包编号" />
          <span v-if="ingestForm.sourceType === 'KNOWLEDGE_PACK'" class="muted">知识包还需在来源解析时选定证据条目，整包无法直接生产。</span>
        </el-form-item>
        <el-form-item label="来源链接">
          <el-input v-model.trim="ingestForm.url" maxlength="2048" placeholder="https://…" />
          <span v-if="['HOT','RSS','NEWS'].includes(ingestForm.sourceType)" class="muted">新闻生产需要可追溯的 HTTPS 正文链接。</span>
        </el-form-item>
        <el-form-item label="发布方"><el-input v-model.trim="ingestForm.publisher" maxlength="200" /></el-form-item>
        <el-form-item label="热度"><el-input-number v-model="ingestForm.heat" :min="0" :precision="2" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="ingestVisible = false">取消</el-button><el-button type="primary" @click="submitIngest">写入</el-button></template>
    </el-dialog>

    <el-dialog v-model="manualVisible" title="人工改判（生成派生快照）" width="min(92vw, 560px)">
      <el-form :model="manualForm" label-width="90px">
        <el-form-item label="快照"><el-input v-model="manualForm.snapshotId" disabled /></el-form-item>
        <el-form-item label="决策"><el-select v-model="manualForm.decision"><el-option v-for="d in ['ARTICLE','VIDEO','HOLD','REJECT']" :key="d" :label="d" :value="d" /></el-select></el-form-item>
        <el-form-item label="角度"><el-input v-model="manualForm.angle" maxlength="500" /></el-form-item>
        <el-form-item label="原因"><el-input v-model="manualForm.reason" type="textarea" :rows="3" maxlength="1000" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="manualVisible = false">取消</el-button><el-button type="primary" @click="submitManual">生成派生快照</el-button></template>
    </el-dialog>

    <el-dialog v-model="decideVisible" title="生成选题决策" width="min(92vw, 560px)">
      <el-form :model="decideForm" label-width="90px">
        <el-form-item label="主题"><el-input :model-value="decideForm.topicTitle" disabled /></el-form-item>
        <el-form-item label="产品线"><el-select v-model="decideForm.line"><el-option label="ARTICLE" value="ARTICLE" /><el-option label="VIDEO" value="VIDEO" /></el-select></el-form-item>
        <el-form-item label="账号" required><el-input v-model.trim="decideForm.accountId" maxlength="64" placeholder="填写该产品线的发布账号" /></el-form-item>
        <el-form-item label="角度"><el-input v-model="decideForm.angle" maxlength="500" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="decideVisible = false">取消</el-button><el-button type="primary" @click="submitDecide">冻结决策</el-button></template>
    </el-dialog>

  </div>
</template>

<script setup name="HeronTopicRadar" lang="ts">
import {
  createTopicSnapshot, decideSnapshotItem, getTopicSnapshot, ingestTopic, launchVibeFromDecision,
  listSnapshotDecisions, listTopicSnapshots, manualDecision, pageTopics
} from '@/api/heron/topic';
import type {
  Topic, TopicDecision, TopicPageQuery, TopicSnapshotItem, TopicSnapshotRow, TopicSnapshotView
} from '@/api/heron/topic/types';
import { utcText } from '../../shared/heron-time';
import ArticleRunDialog from '../../article/work/ArticleRunDialog.vue';
import { checkPermi } from '@/utils/permission';
import modal from '@/plugins/modal';

const router = useRouter();

const timeText = utcText;
const short = (value?: string) => (value ? `${value.slice(0, 10)}…${value.slice(-6)}` : '-');
const loading = ref(false);
const decisionLoading = ref(false);
const total = ref(0);
const topics = ref<Topic[]>([]);
const snapshots = ref<TopicSnapshotRow[]>([]);
const snapshotItems = reactive(new Map<string, TopicSnapshotItem[]>());
const loadingItems = reactive(new Set<string>());
const freezing = ref(false);
const articleVisible = ref(false);
const articleDecision = ref<TopicDecision>();
const vibeVisible = ref(false);
const vibeDecision = ref<TopicDecision>();
const vibeGenre = ref('');
const vibeGenres = [
  { value: 'NEWS_EXPLAINER', label: 'NEWS_EXPLAINER · 新闻解释' },
  { value: 'DATA_BOARD', label: 'DATA_BOARD · 数据看板' },
  { value: 'TREND_INSIGHT', label: 'TREND_INSIGHT · 趋势洞察' },
  { value: 'KNOWLEDGE_EXPLAINER', label: 'KNOWLEDGE_EXPLAINER · 知识解释' }
];
const decisions = ref<TopicDecision[]>([]);
const activeSnapshotId = ref<string>('');
const queryParams = reactive<TopicPageQuery>({ pageNum: 1, pageSize: 10 });
const ingestVisible = ref(false);
const manualVisible = ref(false);
const decideVisible = ref(false);
const launchingId = ref<string>('');
const sources = { HOT: '热点', RSS: 'RSS 订阅', NEWS: '新闻', DATASET: '数据集', TREND: '趋势快照', KNOWLEDGE_PACK: '知识包' };
const verdicts: Record<string, string> = { ELIGIBLE: '可启动', HOLD: '暂缓', REJECT: '不通过' };
const decisionReason = (row: TopicDecision) => {
  try {
    const reason = JSON.parse(row.reasonJson || '{}');
    if (reason?.accountFitRejectCode === 'TOPIC_ACCOUNT_FIT') return '账号与选题适配度不足';
    if (reason?.rejectCode) return String(reason.rejectCode);
    if (Array.isArray(reason?.accountFitConflicts) && reason.accountFitConflicts.length) return reason.accountFitConflicts.join('、');
    if (typeof reason?.accountFit === 'number') return `账号适配度 ${reason.accountFit}`;
  } catch {
    // 旧快照可能没有结构化原因，保留原决策。
  }
  return row.decision === 'ELIGIBLE' ? '' : '请核对快照建议、产品线与账号';
};

const ingestForm = reactive<Record<string, any>>({ title: '', category: '', sourceType: 'HOT', sourceItemId: '', url: '', publisher: '', heat: 0 });
const manualForm = reactive<Record<string, any>>({ topicId: '', snapshotId: '', decision: 'ARTICLE', angle: '', reason: '' });
const decideForm = reactive<Record<string, any>>({ snapshotId: '', itemId: '', topicTitle: '', line: 'ARTICLE', accountId: '', angle: '' });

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

const onExpand = async (row: TopicSnapshotRow, expanded: TopicSnapshotRow[] | boolean) => {
  const opened = Array.isArray(expanded) ? expanded.some(item => item.id === row.id) : expanded;
  if (!opened || snapshotItems.has(row.id) || loadingItems.has(row.id)) return;
  loadingItems.add(row.id);
  try {
    const { data } = await getTopicSnapshot(row.id);
    if (data) snapshotItems.set(row.id, data.items);
  } finally {
    loadingItems.delete(row.id);
  }
};

const loadAll = async () => {
  const [, res] = await Promise.all([loadTopics(), listTopicSnapshots(20)]);
  snapshots.value = res.data || [];
  const current = snapshots.value.find(row => row.id === activeSnapshotId.value) || snapshots.value[0];
  if (current) await loadDecisions(current.id);
  else {
    activeSnapshotId.value = '';
    decisions.value = [];
  }
};

const loadDecisions = async (snapshotId: string) => {
  activeSnapshotId.value = snapshotId;
  decisions.value = [];
  decisionLoading.value = true;
  try {
    const res = await listSnapshotDecisions(snapshotId);
    if (activeSnapshotId.value === snapshotId) decisions.value = res.data || [];
  } finally {
    if (activeSnapshotId.value === snapshotId) decisionLoading.value = false;
  }
};

const showSnapshot = async ({ snapshot, items }: TopicSnapshotView) => {
  snapshots.value = [snapshot, ...snapshots.value.filter(row => row.id !== snapshot.id)];
  snapshotItems.set(snapshot.id, items);
  await loadDecisions(snapshot.id);
};

const createSnapshot = async (topicId?: string) => {
  if (freezing.value) return;
  freezing.value = true;
  try {
    const { data } = await createTopicSnapshot(topicId ? { topicIds: [topicId] } : { limit: 20 });
    if (!data) return modal.msgWarning('未收到快照，请刷新列表');
    await showSnapshot(data);
    if (!data.items.length) return modal.msgWarning('暂无符合生产条件的选题');
    if (topicId) openDecide(data.snapshot, data.items[0]);
    else modal.msgSuccess('快照已冻结');
  } finally {
    freezing.value = false;
  }
};

const submitIngest = async () => {
  if (!ingestForm.title) return modal.msgWarning('标题不能为空');
  await ingestTopic({ ...ingestForm });
  ingestVisible.value = false;
  modal.msgSuccess('来源条目已写入');
  await loadTopics();
};

const openManual = (snapshot: TopicSnapshotRow, row: TopicSnapshotItem) => {
  manualForm.topicId = row.item.topicId;
  manualForm.snapshotId = snapshot.id;
  manualForm.decision = row.item.decision;
  manualForm.angle = row.item.angle || row.topicTitle;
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
  if (res.data) await showSnapshot(res.data);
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
  modal.msgSuccess('选题决策已冻结');
};

const openArticle = (row: TopicDecision) => {
  articleDecision.value = row;
  articleVisible.value = true;
};

const openArticleRun = (projectId: string, runId: string | null) => {
  router.push({ path: '/heron/article-work', query: { projectId, runId: runId || undefined } });
};

const openVideo = (row: TopicDecision) => {
  if (row.line !== 'VIDEO' || row.decision !== 'ELIGIBLE') return;
  vibeDecision.value = row;
  vibeGenre.value = '';
  vibeVisible.value = true;
};

const confirmLaunchVideo = async () => {
  if (vibeDecision.value) await launchVideo(vibeDecision.value);
};

const launchVideo = async (row: TopicDecision) => {
  if (launchingId.value || row.line !== 'VIDEO' || row.decision !== 'ELIGIBLE') return;
  launchingId.value = String(row.id);
  try {
    const res = await launchVibeFromDecision(row.id, vibeGenre.value ? { genre: vibeGenre.value as 'NEWS_EXPLAINER' | 'DATA_BOARD' | 'TREND_INSIGHT' | 'KNOWLEDGE_EXPLAINER' } : {});
    vibeVisible.value = false;
    const message = res.data.reused
      ? `已启动，正在复用 Run ${res.data.runId}，项目 ${res.data.projectId}`
      : `已启动 Run ${res.data.runId}，项目 ${res.data.projectId}`;
    modal.msgSuccess(message);
    router.push({ path: '/heron/project-studio', query: { projectId: String(res.data.projectId) } });
  } finally {
    launchingId.value = '';
  }
};

onMounted(loadAll);
</script>

<style scoped>
.toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }
.vibe-form { margin-top: 14px; }
.vibe-form .muted { margin: 6px 0 0; line-height: 1.5; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.title { font-weight: 600; }
.muted { color: #6b7280; font-size: 12px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.mt-3 { margin-top: 12px; }
.decision-detail { margin: 12px 20px; display: grid; grid-template-columns: 5em 1fr; gap: 8px; }
.decision-detail dd { margin: 0; overflow-wrap: anywhere; }
</style>
