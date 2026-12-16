<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div>
            <h3>图文工作台</h3>
            <p>输入选题新建项目，或从选题雷达启动。每次生产都保留独立的任务记录和版本。</p>
          </div>
          <div class="actions">
            <el-button v-hasPermi="['heron:topic:query']" @click="router.push('/heron/topic-radar')">选题雷达</el-button>
            <el-button v-hasPermi="['heron:articleProject:add']" type="primary" plain icon="Plus" @click="createVisible = true">新建项目</el-button>
            <el-button icon="Refresh" aria-label="刷新项目" circle @click="loadProjects" />
          </div>
        </div>
      </template>

      <el-table v-loading="loading" :data="projects" border>
        <el-table-column label="项目" min-width="260">
          <template #default="{ row }">
            <div class="title">{{ row.title }}</div>
            <div class="muted mono">{{ row.id }} · {{ row.accountId }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="130" />
        <el-table-column label="最新版本" width="200">
          <template #default="{ row }"><span class="mono">{{ row.latestVersionId || '未产出' }}</span></template>
        </el-table-column>
        <el-table-column label="更新时间" width="180"><template #default="{ row }">{{ timeText(row.updateTime) }}</template></el-table-column>
        <el-table-column label="操作" width="260" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openRuns(row as ArticleProject)">运行</el-button>
            <el-button link type="primary" @click="openVersions(row as ArticleProject)">版本</el-button>
            <el-button v-hasPermi="['heron:articleProject:generate']" link type="primary" :disabled="row.status === 'RUNNING'" @click="openCreateRun(row as ArticleProject)">启动生产</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="loadProjects" />
    </el-card>

    <el-dialog v-model="createVisible" title="新建图文项目" width="min(92vw, 620px)">
      <el-form :model="createForm" label-width="100px" :disabled="creating">
        <el-form-item label="选题" required><el-input v-model.trim="createForm.title" maxlength="300" placeholder="输入读者关心的问题或事件" /></el-form-item>
        <el-form-item label="账号" required><el-input v-model.trim="createForm.accountId" maxlength="64" placeholder="toutiao-main" /></el-form-item>
        <el-form-item label="创作角度"><el-input v-model.trim="createForm.angle" type="textarea" :rows="2" maxlength="500" placeholder="可选，下一步可调整" /></el-form-item>
        <el-form-item label="旧工作单"><el-input v-model.trim="createForm.legacyWorkId" placeholder="可选，兼容旧图文单" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="creating" @click="createVisible = false">取消</el-button>
        <el-button :loading="creating" @click="submitCreate(false)">仅建项目</el-button>
        <el-button v-hasPermi="['heron:articleProject:generate']" type="primary" :loading="creating" @click="submitCreate(true)">创建并配置生产</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="runDrawer" title="运行历史" size="min(1100px, 98vw)" @close="loadProjects">
      <div class="drawer-head">
        <strong>{{ activeProject?.title }}</strong>
        <el-button v-if="activeProject" size="small" @click="openVersions(activeProject)">查看版本</el-button>
      </div>

      <el-card shadow="never">
        <template #header>
          <div class="drawer-head">
            <strong>生产记录</strong>
            <el-button :loading="productionLoading" icon="Refresh" size="small" @click="activeProject && openRuns(activeProject, selectedRunId)">刷新</el-button>
          </div>
        </template>
        <el-table v-loading="productionLoading" :data="productionRuns" border size="small">
          <el-table-column label="Run" width="190"><template #default="{ row }"><span class="mono">{{ row.id }}</span></template></el-table-column>
          <el-table-column label="状态" width="110"><template #default="{ row }">{{ productionStatusText[(row as ProductionTask).status] || row.status }}</template></el-table-column>
          <el-table-column prop="stage" label="当前节点" width="130"><template #default="{ row }">{{ row.stage || '-' }}</template></el-table-column>
          <el-table-column label="进度" width="80"><template #default="{ row }">{{ row.progress == null ? '—' : row.progress + '%' }}</template></el-table-column>
          <el-table-column label="开始时间" width="170"><template #default="{ row }">{{ timeText(row.startedAt) }}</template></el-table-column>
          <el-table-column label="操作" width="100"><template #default="{ row }"><el-button link type="primary" @click="selectedRunId = row.id">阶段</el-button></template></el-table-column>
          <template #empty>{{ runsError || '暂无生产记录' }}</template>
        </el-table>
        <ArticleRunDetail
          v-if="runDrawer && activeProject && selectedRunId"
          :key="selectedRunId"
          :project-id="activeProject.id"
          :run-id="selectedRunId"
          @updated="updateRun"
        />
      </el-card>

      <template v-if="runs.length">
      <div class="drawer-section-title"><strong>旧版运行历史</strong></div>
      <el-table :data="runs" border size="small">
        <el-table-column prop="runNo" label="#" width="60" />
        <el-table-column prop="status" label="状态" width="130" />
        <el-table-column prop="currentStage" label="当前阶段" width="130" />
        <el-table-column label="输入哈希" min-width="180"><template #default="{ row }"><span class="mono">{{ short(row.inputHash) }}</span></template></el-table-column>
        <el-table-column label="操作" width="260">
          <template #default="{ row }">
            <el-button link type="primary" @click="loadRun(row as ArticleRun)">任务</el-button>
            <el-button v-hasPermi="['heron:articleProject:edit']" link type="danger" @click="cancelRun(row as ArticleRun)">取消</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-card v-if="activeRun" shadow="never" class="mt-3">
        <template #header><strong>Run {{ activeRun.run.id }} · {{ activeRun.run.status }}</strong></template>
        <el-table :data="activeRun.tasks" border size="small">
          <el-table-column prop="stage" label="阶段" width="120" />
          <el-table-column prop="status" label="状态" width="130" />
          <el-table-column prop="attempt" label="尝试" width="80" />
          <el-table-column label="错误" min-width="180"><template #default="{ row }">{{ row.errorReason || row.errorCode || '-' }}</template></el-table-column>
          <el-table-column label="操作" width="180">
            <template #default="{ row }">
              <el-button v-if="row.status !== 'SUCCEEDED'" v-hasPermi="['heron:articleProject:edit']" link type="primary" @click="complete(row as ArticleTask)">完成阶段</el-button>
              <el-button v-hasPermi="['heron:articleProject:edit']" link type="warning" @click="retry(row as ArticleTask)">重试</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
      </template>
    </el-drawer>

    <el-drawer v-model="versionDrawer" title="版本历史" size="62%">
      <el-table :data="versions" border>
        <el-table-column prop="versionNo" label="版本" width="80" />
        <el-table-column label="SHA" min-width="200"><template #default="{ row }"><span class="mono">{{ short(row.contentSha256) }}</span></template></el-table-column>
        <el-table-column prop="reviewStatus" label="审稿状态" width="130" />
        <el-table-column prop="voiceProfileVersion" label="文风版本" width="140" />
        <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.createTime) }}</template></el-table-column>
        <el-table-column label="操作" width="168">
          <template #default="{ row }">
            <el-button v-hasPermi="['heron:articleReview:query']" link type="primary" @click="preview(row as ArticleVersion)">预览审稿</el-button>
            <el-button link type="primary" @click="copy(row.id)">复制 ID</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-alert class="mt-3" type="info" :closable="false" title="在「图文编辑台」中选择同一项目与版本，可查看证据、Claim、审稿和视觉槽位。" />
    </el-drawer>

    <ArticleRunDialog v-model="runCreateVisible" :project="activeProject" :intent="initialIntent" @launched="openReceipt" />
  </div>
</template>

<script setup name="HeronArticleWork" lang="ts">
import {
  cancelArticleRun, completeArticleStage, createArticleProject, getArticleProject, getArticleRun,
  listArticleProjects, listArticleRuns, listArticleProductionRuns, listArticleVersions, retryArticleTask
} from '@/api/heron/article';
import ArticleRunDialog from './ArticleRunDialog.vue';
import ArticleRunDetail from './ArticleRunDetail.vue';
import { productionStatusText } from '../../video/production/task-state';
import type { ProductionTask } from '@/api/heron/production/types';
import type { ArticlePageQuery, ArticleProject, ArticleRun, ArticleRunView, ArticleTask, ArticleVersion } from '@/api/heron/article/types';
import { utcText } from '../../shared/heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const router = useRouter();
const route = useRoute();
const loading = ref(false);
const total = ref(0);
const projects = ref<ArticleProject[]>([]);
const runs = ref<ArticleRun[]>([]);
const productionRuns = ref<ProductionTask[]>([]);
const versions = ref<ArticleVersion[]>([]);
const queryParams = reactive<ArticlePageQuery>({ pageNum: 1, pageSize: 10, status: '' });
const createVisible = ref(false);
const runDrawer = ref(false);
const versionDrawer = ref(false);
const runCreateVisible = ref(false);
const productionLoading = ref(false);
const activeProject = ref<ArticleProject | null>(null);
const activeRun = ref<ArticleRunView | null>(null);
const selectedRunId = ref('');
const runsError = ref('');
const creating = ref(false);
const initialIntent = ref('');
const createForm = reactive({ title: '', accountId: 'toutiao-main', angle: '', legacyWorkId: '' });

const short = (v?: string) => (v ? `${v.slice(0, 12)}…${v.slice(-8)}` : '-');

const loadProjects = async () => {
  loading.value = true;
  try {
    const res = await listArticleProjects(queryParams);
    projects.value = res.data?.rows || [];
    total.value = res.data?.total || 0;
  } finally {
    loading.value = false;
  }
};

const submitCreate = async (start: boolean) => {
  if (creating.value) return;
  if (!createForm.title || !createForm.accountId) return modal.msgWarning('标题和账号不能为空');
  if (createForm.legacyWorkId && !/^[1-9]\d{0,18}$/.test(createForm.legacyWorkId)) return modal.msgWarning('旧工作单 ID 不合法');
  creating.value = true;
  try {
    const { data } = await createArticleProject({ ...createForm, legacyWorkId: createForm.legacyWorkId || undefined });
    if (!data?.id) return modal.msgWarning('未返回项目 ID，请先刷新项目列表');
    createVisible.value = false;
    modal.msgSuccess('项目已创建');
    if (start) openCreateRun(data, createForm.angle);
    Object.assign(createForm, { title: '', angle: '', legacyWorkId: '' });
    queryParams.pageNum = 1;
    await loadProjects();
  } finally {
    creating.value = false;
  }
};

let runsSeq = 0;
const openRuns = async (row: ArticleProject, runId?: string | null) => {
  const seq = ++runsSeq;
  activeProject.value = row;
  activeRun.value = null;
  selectedRunId.value = '';
  runsError.value = '';
  runs.value = [];
  productionRuns.value = [];
  productionLoading.value = true;
  runDrawer.value = true;
  try {
    const [legacy, production] = await Promise.allSettled([listArticleRuns(row.id), listArticleProductionRuns(row.id)]);
    if (seq !== runsSeq || !runDrawer.value) return;
    runs.value = legacy.status === 'fulfilled' ? legacy.value.data || [] : [];
    productionRuns.value = production.status === 'fulfilled' ? production.value.data || [] : [];
    if (production.status === 'rejected') runsError.value = '生产记录加载失败，请刷新';
    selectedRunId.value = runId || productionRuns.value[0]?.id || '';
  } finally {
    if (seq === runsSeq) productionLoading.value = false;
  }
};

const updateRun = (run: ProductionTask) => {
  const row = productionRuns.value.find(item => item.id === run.id);
  if (row) Object.assign(row, run);
  else productionRuns.value.unshift(run);
};

const openReceipt = async (projectId: string, runId?: string | null) => {
  const project = (await getArticleProject(projectId)).data;
  if (project) await openRuns(project, runId);
};

const openVersions = async (row: ArticleProject) => {
  activeProject.value = row;
  const res = await listArticleVersions(row.id);
  versions.value = res.data || [];
  versionDrawer.value = true;
};

const openCreateRun = (row: ArticleProject, intent = '') => {
  activeProject.value = row;
  initialIntent.value = intent;
  runCreateVisible.value = true;
};

const preview = (version: ArticleVersion) => {
  if (!activeProject.value) return;
  versionDrawer.value = false;
  runDrawer.value = false;
  router.push({ path: '/heron/article-studio', query: { projectId: activeProject.value.id, versionId: version.id } });
};

const loadRun = async (row: ArticleRun) => {
  const res = await getArticleRun(row.id);
  activeRun.value = res.data;
};

const complete = async (task: Record<string, any>) => {
  if (!activeRun.value) return;
  await completeArticleStage(activeRun.value.run.id, task.stage, task.outputArtifactId);
  await loadRun(activeRun.value.run);
  modal.msgSuccess('阶段已完成');
};

const retry = async (task: Record<string, any>) => {
  await retryArticleTask(task.id);
  if (activeRun.value) await loadRun(activeRun.value.run);
  modal.msgSuccess('已重试');
};

const cancelRun = async (row: ArticleRun) => {
  await modal.confirm(`取消 Run ${row.id}？`);
  await cancelArticleRun(row.id);
  if (activeProject.value) await openRuns(activeProject.value);
  modal.msgSuccess('Run 已取消');
};

const copy = async (value: string) => {
  await navigator.clipboard.writeText(String(value));
  modal.msgSuccess('已复制');
};

onMounted(loadProjects);
watch(() => route.fullPath, () => {
  const { projectId, runId } = route.query;
  if (!route.path.endsWith('/article-work') || typeof projectId !== 'string' || !/^[1-9]\d{0,18}$/.test(projectId)) return;
  void openReceipt(projectId, typeof runId === 'string' && /^[1-9]\d{0,18}$/.test(runId) ? runId : null);
}, { immediate: true });
</script>

<style scoped>
.toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.title { font-weight: 600; }
.muted { color: var(--el-text-color-regular); font-size: 12px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.drawer-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.drawer-section-title { display: flex; align-items: baseline; gap: 10px; margin: 18px 0 10px; }
.drawer-section-title .muted { font-size: 12px; }
.mt-3 { margin-top: 12px; }
</style>
