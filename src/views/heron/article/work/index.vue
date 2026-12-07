<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div>
            <h3>图文工作台</h3>
            <p>项目是持续作品；每条 Run 固定输入并预建七个阶段。阶段完成只写状态，不伪造产物。</p>
          </div>
          <div class="actions">
            <el-button v-hasPermi="['heron:articleProject:add']" type="primary" plain icon="Plus" @click="createVisible = true">新建项目</el-button>
            <el-button icon="Refresh" circle @click="loadProjects" />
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
            <el-button v-hasPermi="['heron:articleProject:generate']" link type="primary" @click="openCreateRun(row as ArticleProject)">发起 Run</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="loadProjects" />
    </el-card>

    <el-dialog v-model="createVisible" title="新建图文项目" width="620px">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="标题"><el-input v-model="createForm.title" maxlength="300" /></el-form-item>
        <el-form-item label="账号"><el-input v-model="createForm.accountId" placeholder="toutiao-main" /></el-form-item>
        <el-form-item label="主题 ID"><el-input v-model="createForm.topicId" placeholder="可选，来自选题雷达" /></el-form-item>
        <el-form-item label="角度"><el-input v-model="createForm.angle" type="textarea" :rows="2" maxlength="500" /></el-form-item>
        <el-form-item label="旧工作单"><el-input v-model="createForm.legacyWorkId" placeholder="可选，兼容旧图文单" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="createVisible = false">取消</el-button><el-button type="primary" @click="submitCreate">创建</el-button></template>
    </el-dialog>

    <el-drawer v-model="runDrawer" title="运行历史" size="58%">
      <div class="drawer-head"><strong>{{ activeProject?.title }}</strong><el-button v-hasPermi="['heron:articleProject:generate']" size="small" type="primary" @click="openCreateRun(activeProject)">发起 Run</el-button></div>
      <el-table :data="runs" border>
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
    </el-drawer>

    <el-drawer v-model="versionDrawer" title="版本历史" size="62%">
      <el-table :data="versions" border>
        <el-table-column prop="versionNo" label="版本" width="80" />
        <el-table-column label="SHA" min-width="200"><template #default="{ row }"><span class="mono">{{ short(row.contentSha256) }}</span></template></el-table-column>
        <el-table-column prop="reviewStatus" label="审稿状态" width="130" />
        <el-table-column prop="voiceProfileVersion" label="文风版本" width="140" />
        <el-table-column label="时间" width="180"><template #default="{ row }">{{ timeText(row.createTime) }}</template></el-table-column>
        <el-table-column label="操作" width="130"><template #default="{ row }"><el-button link type="primary" @click="copy(row.id)">复制 ID</el-button></template></el-table-column>
      </el-table>
      <el-alert class="mt-3" type="info" :closable="false" title="在「图文编辑台」中选择同一项目与版本，可查看证据、Claim、审稿和视觉槽位。" />
    </el-drawer>

    <el-dialog v-model="runCreateVisible" title="发起 Run" width="520px">
      <el-form :model="runForm" label-width="100px">
        <el-form-item label="触发方式"><el-select v-model="runForm.triggerType"><el-option v-for="t in ['MANUAL','SCHEDULED','RETRY','REPAIR']" :key="t" :label="t" :value="t" /></el-select></el-form-item>
        <el-form-item label="输入哈希"><el-input v-model="runForm.inputHash" placeholder="64 位 sha256；留空按项目与时间生成" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="runCreateVisible = false">取消</el-button><el-button type="primary" @click="submitRun">创建</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronArticleWork" lang="ts">
import {
  cancelArticleRun, completeArticleStage, createArticleProject, createArticleRun, getArticleRun,
  listArticleProjects, listArticleRuns, listArticleVersions, retryArticleTask
} from '@/api/heron/article';
import type { ArticlePageQuery, ArticleProject, ArticleRun, ArticleRunView, ArticleTask, ArticleVersion } from '@/api/heron/article/types';
import { utcText } from '../../heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const loading = ref(false);
const total = ref(0);
const projects = ref<ArticleProject[]>([]);
const runs = ref<ArticleRun[]>([]);
const versions = ref<ArticleVersion[]>([]);
const queryParams = reactive<ArticlePageQuery>({ pageNum: 1, pageSize: 10, status: '' });
const createVisible = ref(false);
const runDrawer = ref(false);
const versionDrawer = ref(false);
const runCreateVisible = ref(false);
const activeProject = ref<ArticleProject | null>(null);
const activeRun = ref<ArticleRunView | null>(null);
const createForm = reactive<Record<string, any>>({ title: '', accountId: 'toutiao-main', topicId: '', angle: '', legacyWorkId: '' });
const runForm = reactive<Record<string, any>>({ triggerType: 'MANUAL', inputHash: '' });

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

const submitCreate = async () => {
  if (!createForm.title || !createForm.accountId) return modal.msgWarning('标题和账号不能为空');
  const payload = { ...createForm };
  if (!payload.topicId) delete payload.topicId;
  if (!payload.legacyWorkId) delete payload.legacyWorkId;
  await createArticleProject(payload);
  createVisible.value = false;
  modal.msgSuccess('项目已创建');
  await loadProjects();
};

const openRuns = async (row: ArticleProject) => {
  activeProject.value = row;
  activeRun.value = null;
  const res = await listArticleRuns(row.id);
  runs.value = res.data || [];
  runDrawer.value = true;
};

const openVersions = async (row: ArticleProject) => {
  activeProject.value = row;
  const res = await listArticleVersions(row.id);
  versions.value = res.data || [];
  versionDrawer.value = true;
};

const openCreateRun = (row?: ArticleProject | null) => {
  if (!row) return;
  activeProject.value = row;
  runForm.inputHash = '';
  runCreateVisible.value = true;
};

const sha256Hex = async (text: string) => {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
};

const submitRun = async () => {
  if (!activeProject.value) return;
  const hash = runForm.inputHash || (await sha256Hex(`${activeProject.value.id}:${Date.now()}`));
  await createArticleRun(activeProject.value.id, { triggerType: runForm.triggerType, inputHash: hash });
  runCreateVisible.value = false;
  modal.msgSuccess('Run 已创建，七个阶段任务已预建');
  await openRuns(activeProject.value);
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
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.title { font-weight: 600; }
.muted { color: #6b7280; font-size: 12px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.drawer-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.mt-3 { margin-top: 12px; }
</style>
