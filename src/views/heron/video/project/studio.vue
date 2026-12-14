<template>
  <div class="p-2 app-container heron-project-studio-page">
    <el-card shadow="hover" class="studio-header">
      <div class="studio-head">
        <div class="studio-title">
          <el-button link icon="ArrowLeft" @click="backToList">项目库</el-button>
          <h2>{{ project?.title || '加载中…' }}</h2>
          <el-tag v-if="project" :type="projectStatusTag[project.status] || 'info'">
            {{ projectStatusText[project.status] || project.status }}
          </el-tag>
        </div>
        <div class="studio-actions">
          <el-button icon="Refresh" :loading="loading" @click="loadAll">刷新</el-button>
          <el-button
            v-hasPermi="['heron:project:generate']"
            type="primary"
            icon="VideoPlay"
            :disabled="!project || project.activeRunStatus === 'queued' || project.activeRunStatus === 'running'"
            @click="openRun"
          >
            发起运行
          </el-button>
          <el-button v-if="project?.legacyWorkId" icon="VideoCamera" @click="openWorkStudio">
            打开作品工作室
          </el-button>
        </div>
      </div>
    </el-card>

    <el-card v-loading="loading" shadow="hover" class="overview-card">
      <template #header>
        <div class="panel-heading"><h3>项目概览</h3></div>
      </template>
      <el-descriptions v-if="project" :column="3" border>
        <el-descriptions-item label="选题">{{ project.topic || '未填写' }}</el-descriptions-item>
        <el-descriptions-item label="来源">
          {{ originText[project.originType] || project.originType }}
        </el-descriptions-item>
        <el-descriptions-item label="当前版本">
          <span v-if="project.currentVersionId" class="mono">{{ project.currentVersionId }}</span>
          <span v-else>未产出</span>
        </el-descriptions-item>
        <el-descriptions-item label="活动 Run">
          <span v-if="project.activeRunId" class="mono">{{ project.activeRunId }}</span>
          <span v-else>无</span>
        </el-descriptions-item>
        <el-descriptions-item label="项目版本">r{{ project.revision }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ timeText(project.updateTime) }}</el-descriptions-item>
      </el-descriptions>
      <div v-if="project?.activeRunStatus" class="active-run">
        <span>当前运行：{{ runStatusText[project.activeRunStatus] || project.activeRunStatus }}</span>
        <span v-if="project.activeRunStage">· {{ project.activeRunStage }}</span>
        <el-progress :percentage="project.activeRunProgress || 0" :show-text="false" class="active-progress" />
      </div>
    </el-card>

    <el-card shadow="hover" class="tabs-card">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="生产流程" name="process">
          <div class="tab-toolbar">
            <el-select v-model="selectedRunId" placeholder="选择 Run" class="w-[260px]" @change="loadRunDetail">
              <el-option
                v-for="run in runs"
                :key="run.runId"
                :label="`#${run.runNo ?? '-'} · ${runStatusText[run.status] || run.status}`"
                :value="run.runId"
              />
            </el-select>
            <el-button icon="Refresh" :loading="detailLoading" @click="loadRunDetail">刷新</el-button>
          </div>
          <el-table v-loading="detailLoading" border class="data-table" :data="runTasks">
            <el-table-column label="节点" prop="nodeKey" min-width="150" />
            <el-table-column label="状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag :type="runTaskStatusTag[row.status] || 'info'">
                  {{ runTaskStatusText[row.status] || row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="尝试" width="80" align="center">
              <template #default="{ row }">{{ row.attemptCount }}/{{ row.maxAttempts }}</template>
            </el-table-column>
            <el-table-column label="执行器" min-width="130" prop="executorKey" />
            <el-table-column label="开始" width="170" align="center">
              <template #default="{ row }">{{ timeText(row.startedAt) }}</template>
            </el-table-column>
            <el-table-column label="失败原因" min-width="220" show-overflow-tooltip>
              <template #default="{ row }">
                <span v-if="row.errorReason" class="error-text">{{ row.errorCode }} · {{ row.errorReason }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" align="center">
              <template #default="{ row }">
                <el-button link type="primary" icon="Document" @click="openTask(row as RunTask)">详情</el-button>
                <el-button
                  v-if="row.retryable"
                  v-hasPermi="['heron:project:generate']"
                  link
                  type="primary"
                  icon="Refresh"
                  @click="retryTask(row as RunTask)"
                >
                  重试
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <p v-if="!runTasks.length" class="empty-tip">该 Run 还没有子任务记录。</p>
        </el-tab-pane>

        <el-tab-pane label="版本历史" name="versions">
          <el-table border class="data-table" :data="runs">
            <el-table-column label="Run" width="80" align="center">
              <template #default="{ row }">#{{ row.runNo ?? '-' }}</template>
            </el-table-column>
            <el-table-column label="类型" width="90" align="center">
              <template #default="{ row }">{{ runKindText[row.runKind] || row.runKind || '-' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="110" align="center">
              <template #default="{ row }">
                <el-tag :type="runStatusTag[row.status] || 'info'">
                  {{ runStatusText[row.status] || row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="版本" width="160" align="center">
              <template #default="{ row }">
                <span v-if="row.versionId" class="mono">{{ row.versionId }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="开始" width="170" align="center">
              <template #default="{ row }">{{ timeText(row.startedAt) }}</template>
            </el-table-column>
            <el-table-column label="结束" width="170" align="center">
              <template #default="{ row }">{{ timeText(row.finishedAt) }}</template>
            </el-table-column>
            <el-table-column label="失败原因" min-width="220" show-overflow-tooltip>
              <template #default="{ row }">
                <span v-if="row.errorReason" class="error-text">{{ row.errorCode }} · {{ row.errorReason }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
          </el-table>
          <p v-if="!runs.length" class="empty-tip">还没有运行记录；发起 Run 后会在这里出现。</p>
        </el-tab-pane>

        <el-tab-pane label="资产使用" name="assets">
          <div class="tab-toolbar">
            <el-button
              v-hasPermi="['heron:asset:edit']"
              type="primary"
              plain
              icon="Plus"
              :disabled="!selectedRunId"
              @click="openBindAsset"
            >
              绑定资产
            </el-button>
          </div>
          <el-table v-loading="detailLoading" border class="data-table" :data="runAssets">
            <el-table-column label="资产" min-width="180">
              <template #default="{ row }">
                <span>{{ row.assetName || row.assetId }}</span>
                <span class="muted"> · {{ assetTypeText[row.assetType] || row.assetType }}</span>
              </template>
            </el-table-column>
            <el-table-column label="版本" width="100" align="center">
              <template #default="{ row }">v{{ row.versionNo ?? '-' }}</template>
            </el-table-column>
            <el-table-column label="用途" width="120" align="center" prop="usageRole" />
            <el-table-column label="模式" width="100" align="center">
              <template #default="{ row }">{{ selectionModeText[row.selectionMode] || row.selectionMode }}</template>
            </el-table-column>
            <el-table-column label="镜头" width="150" align="center" prop="shotRef" />
            <el-table-column label="绑定时间" width="170" align="center">
              <template #default="{ row }">{{ timeText(row.createTime) }}</template>
            </el-table-column>
          </el-table>
          <p v-if="!runAssets.length" class="empty-tip">该 Run 还没有绑定资产；AUTO 由导演决定，PINNED 是硬约束。</p>
        </el-tab-pane>

        <el-tab-pane label="产物文件" name="artifacts">
          <el-table v-loading="detailLoading" border class="data-table" :data="artifacts">
            <el-table-column label="产物" prop="artifactId" min-width="140" />
            <el-table-column label="类型" width="110" align="center" prop="artifactType" />
            <el-table-column label="文件" min-width="200" prop="fileName" show-overflow-tooltip />
            <el-table-column label="MIME" width="150" align="center" prop="mediaType" />
            <el-table-column label="大小" width="110" align="center">
              <template #default="{ row }">{{ bytesText(row.bytes) }}</template>
            </el-table-column>
            <el-table-column label="SHA-256" width="160" align="center">
              <template #default="{ row }">
                <el-tooltip :content="row.sha256" placement="top">
                  <span class="mono">{{ short(row.sha256) }}</span>
                </el-tooltip>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100" align="center" prop="status" />
          </el-table>
          <p v-if="!artifacts.length" class="empty-tip">尚无登记产物；DAG 成功收口后会自动登记。</p>
        </el-tab-pane>

        <el-tab-pane label="创意档案" name="creative">
          <el-descriptions v-if="project" :column="2" border>
            <el-descriptions-item label="视觉 Bible">在现有作品工作室查看</el-descriptions-item>
            <el-descriptions-item label="Storyboard">在现有作品工作室查看</el-descriptions-item>
            <el-descriptions-item label="配方 / 风格">在现有作品工作室查看</el-descriptions-item>
            <el-descriptions-item label="返工记录">在现有作品工作室查看</el-descriptions-item>
          </el-descriptions>
          <div class="tab-actions">
            <el-button v-if="project?.legacyWorkId" type="primary" @click="openWorkStudio">打开作品工作室</el-button>
            <p v-else class="empty-tip">首次运行后会生成承载作品，工作室入口随即可用。</p>
          </div>
        </el-tab-pane>

        <el-tab-pane label="审片与发布" name="review">
          <div class="tab-actions">
            <el-button type="primary" @click="openExisting('/heron/review')">审片中心</el-button>
            <el-button @click="openExisting('/heron/publish')">发布记录</el-button>
            <el-button v-if="project?.legacyWorkId" @click="openWorkStudio">作品工作室内审片</el-button>
          </div>
          <p class="empty-tip">审批绑定成片与 contact sheet 的 SHA；重渲后不会自动沿用旧批准。</p>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="runDialogVisible" title="发起项目运行" width="480px" append-to-body>
      <el-descriptions v-if="project" :column="1" border>
        <el-descriptions-item label="项目">{{ project.title }}</el-descriptions-item>
        <el-descriptions-item label="当前状态">
          {{ projectStatusText[project.status] || project.status }}
        </el-descriptions-item>
      </el-descriptions>
      <el-form class="mt-4" label-width="90px">
        <el-form-item label="运行类型">
          <el-select v-model="runForm.runKind" class="w-full">
            <el-option v-for="(label, value) in runKindText" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
      </el-form>
      <p class="form-tip">换 Prompt、素材或策略应新建 Run，不会覆盖历史版本。</p>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="runLoading" type="primary" @click="submitRun">发起运行</el-button>
          <el-button @click="runDialogVisible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="taskDialogVisible" title="子任务详情" width="760px" append-to-body>
      <template v-if="taskDetail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="节点">{{ taskDetail.task.nodeKey }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            {{ runTaskStatusText[taskDetail.task.status] || taskDetail.task.status }}
          </el-descriptions-item>
          <el-descriptions-item label="尝试">
            {{ taskDetail.task.attemptCount }}/{{ taskDetail.task.maxAttempts }}
          </el-descriptions-item>
          <el-descriptions-item label="执行器">{{ taskDetail.task.executorKey }}</el-descriptions-item>
          <el-descriptions-item label="输入摘要">{{ taskDetail.task.inputHash || '-' }}</el-descriptions-item>
          <el-descriptions-item label="输出摘要">{{ taskDetail.task.outputHash || '-' }}</el-descriptions-item>
          <el-descriptions-item label="错误" :span="2">
            <span v-if="taskDetail.task.errorReason" class="error-text">
              {{ taskDetail.task.errorCode }} · {{ taskDetail.task.errorReason }}
            </span>
            <span v-else>-</span>
          </el-descriptions-item>
        </el-descriptions>
        <h4 class="section-title">Attempt 历史</h4>
        <el-table border :data="taskDetail.attempts" class="data-table">
          <el-table-column label="#" width="60" align="center" prop="attemptNo" />
          <el-table-column label="状态" width="110" align="center" prop="status" />
          <el-table-column label="模型/执行器" min-width="150">
            <template #default="{ row }">{{ row.provider || '-' }} / {{ row.model || row.executorKey }}</template>
          </el-table-column>
          <el-table-column label="耗时" width="100" align="center">
            <template #default="{ row }">{{ row.elapsedMs ? `${row.elapsedMs} ms` : '-' }}</template>
          </el-table-column>
          <el-table-column label="开始" width="170" align="center">
            <template #default="{ row }">{{ timeText(row.startedAt) }}</template>
          </el-table-column>
          <el-table-column label="错误" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.errorReason" class="error-text">{{ row.errorCode }} · {{ row.errorReason }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
        </el-table>
      </template>
      <template #footer>
        <div class="dialog-footer">
          <el-button
            v-if="taskDetail?.task.retryable"
            v-hasPermi="['heron:project:generate']"
            :loading="retryLoading"
            type="primary"
            @click="retryCurrentTask"
          >
            重试
          </el-button>
          <el-button @click="taskDialogVisible = false">关 闭</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="bindDialogVisible" title="绑定资产版本" width="560px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="资产">
          <el-select v-model="bindForm.assetId" class="w-full" filterable @change="onBindAssetChange">
            <el-option
              v-for="asset in assetOptions"
              :key="asset.id"
              :label="`${assetTypeText[asset.assetType] || asset.assetType} · ${asset.name}`"
              :value="asset.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="版本">
          <el-select v-model="bindForm.assetVersionId" class="w-full" :disabled="!bindForm.assetId">
            <el-option
              v-for="version in assetVersionOptions"
              :key="version.id"
              :label="`v${version.versionNo}${version.license ? ' · ' + version.license : ''}`"
              :value="version.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="用途">
          <el-input v-model="bindForm.usageRole" placeholder="general / character / scene" maxlength="48" />
        </el-form-item>
        <el-form-item label="镜头引用">
          <el-input v-model="bindForm.shotRef" placeholder="shot.s03（可空）" maxlength="160" />
        </el-form-item>
        <el-form-item label="模式">
          <el-select v-model="bindForm.selectionMode" class="w-full">
            <el-option v-for="(label, value) in selectionModeText" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
      </el-form>
      <p class="form-tip">PINNED 是硬约束；资产不可用时任务应 BLOCKED，不允许静默替换。</p>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="bindLoading" type="primary" @click="submitBindAsset">绑 定</el-button>
          <el-button @click="bindDialogVisible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronProjectStudio" lang="ts">
import type { ProjectRun, ProjectRunForm, VideoProject } from '@/api/heron/project/types';
import type { Artifact, RunAsset, RunAssetForm, RunTask, RunTaskDetail } from '@/api/heron/run/types';
import type { Asset, AssetVersion } from '@/api/heron/assetLibrary/types';
import { createProjectRun, getVideoProject, listProjectRuns } from '@/api/heron/project';
import { bindRunAsset, listRunArtifacts, listRunAssets, listRunTasks, getRunTask, retryRunTask } from '@/api/heron/run';
import { getAsset, listAsset } from '@/api/heron/assetLibrary';
import modal from '@/plugins/modal';
import { utcText } from '../../shared/heron-time';
import {
  assetTypeText,
  originText,
  projectStatusTag,
  projectStatusText,
  runKindText,
  runStatusTag,
  runStatusText,
  runTaskStatusTag,
  runTaskStatusText,
  selectionModeText
} from './status';

const route = useRoute();
const router = useRouter();
const timeText = utcText;
const loading = ref(false);
const detailLoading = ref(false);
const runLoading = ref(false);
const retryLoading = ref(false);
const bindLoading = ref(false);
const project = ref<VideoProject>();
const runs = ref<ProjectRun[]>([]);
const selectedRunId = ref<string>('');
const runTasks = ref<RunTask[]>([]);
const artifacts = ref<Artifact[]>([]);
const runAssets = ref<RunAsset[]>([]);
const activeTab = ref('process');
const runDialogVisible = ref(false);
const taskDialogVisible = ref(false);
const bindDialogVisible = ref(false);
const taskDetail = ref<RunTaskDetail>();
const assetOptions = ref<Asset[]>([]);
const assetVersionOptions = ref<AssetVersion[]>([]);
const runForm = reactive<ProjectRunForm>({ runKind: 'initial' });
const bindForm = reactive<RunAssetForm>({
  assetId: '',
  assetVersionId: '',
  usageRole: 'general',
  shotRef: '',
  selectionMode: 'PREFERRED'
});
const projectId = computed(() => String(route.query.projectId || ''));

const loadAll = async () => {
  if (!projectId.value) {
    return;
  }
  loading.value = true;
  try {
    const [projectRes, runsRes] = await Promise.all([
      getVideoProject(projectId.value),
      listProjectRuns(projectId.value)
    ]);
    project.value = projectRes.data;
    runs.value = runsRes.data || [];
    const preferred = project.value?.activeRunId || runs.value[0]?.runId || '';
    if (!selectedRunId.value || !runs.value.some(item => item.runId === selectedRunId.value)) {
      selectedRunId.value = preferred;
    }
    await loadRunDetail();
  } finally {
    loading.value = false;
  }
};

const loadRunDetail = async () => {
  runTasks.value = [];
  artifacts.value = [];
  runAssets.value = [];
  if (!selectedRunId.value) {
    return;
  }
  detailLoading.value = true;
  try {
    const [tasksRes, artifactsRes, assetsRes] = await Promise.all([
      listRunTasks(selectedRunId.value),
      listRunArtifacts(selectedRunId.value),
      listRunAssets(selectedRunId.value)
    ]);
    runTasks.value = tasksRes.data || [];
    artifacts.value = artifactsRes.data || [];
    runAssets.value = assetsRes.data || [];
  } finally {
    detailLoading.value = false;
  }
};

const backToList = () => {
  router.push('/heron/project');
};

const openWorkStudio = () => {
  if (!project.value?.legacyWorkId) {
    return;
  }
  router.push({ path: '/heron/work-studio', query: { workId: project.value.legacyWorkId } });
};

const openExisting = (path: string) => {
  router.push(path);
};

const openRun = () => {
  if (!project.value) {
    return;
  }
  runForm.runKind = runs.value.length ? 'rerun' : 'initial';
  runForm.requestKey = undefined;
  runDialogVisible.value = true;
};

const submitRun = async () => {
  if (!project.value) {
    return;
  }
  runLoading.value = true;
  try {
    const res = await createProjectRun(project.value.id, { ...runForm });
    modal.msgSuccess(`已发起 Run #${res.data?.runNo ?? ''}`);
    runDialogVisible.value = false;
    await loadAll();
  } finally {
    runLoading.value = false;
  }
};

const openTask = async (row: RunTask) => {
  const res = await getRunTask(row.id);
  taskDetail.value = res.data;
  taskDialogVisible.value = true;
};

const retryTask = async (row: RunTask) => {
  retryLoading.value = true;
  try {
    await retryRunTask(row.id);
    modal.msgSuccess('已重新排队');
    await loadRunDetail();
  } finally {
    retryLoading.value = false;
  }
};

const retryCurrentTask = async () => {
  if (!taskDetail.value) {
    return;
  }
  retryLoading.value = true;
  try {
    await retryRunTask(taskDetail.value.task.id);
    modal.msgSuccess('已重新排队');
    taskDialogVisible.value = false;
    await loadRunDetail();
  } finally {
    retryLoading.value = false;
  }
};

const openBindAsset = async () => {
  bindForm.assetId = '';
  bindForm.assetVersionId = '';
  bindForm.usageRole = 'general';
  bindForm.shotRef = '';
  bindForm.selectionMode = 'PREFERRED';
  assetVersionOptions.value = [];
  const res = await listAsset({ pageNum: 1, pageSize: 100, assetType: '', name: '', status: 'active' });
  assetOptions.value = res.data?.rows || [];
  bindDialogVisible.value = true;
};

const onBindAssetChange = async () => {
  bindForm.assetVersionId = '';
  assetVersionOptions.value = [];
  if (!bindForm.assetId) {
    return;
  }
  const res = await getAsset(bindForm.assetId);
  assetVersionOptions.value = res.data?.versions || [];
  if (assetVersionOptions.value.length === 1) {
    bindForm.assetVersionId = assetVersionOptions.value[0].id;
  }
};

const submitBindAsset = async () => {
  if (!selectedRunId.value || !bindForm.assetId || !bindForm.assetVersionId) {
    modal.msgError('请选择资产与版本');
    return;
  }
  bindLoading.value = true;
  try {
    await bindRunAsset(selectedRunId.value, { ...bindForm });
    modal.msgSuccess('资产已绑定');
    bindDialogVisible.value = false;
    await loadRunDetail();
  } finally {
    bindLoading.value = false;
  }
};

const bytesText = (bytes: number) => {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const short = (value?: string) => (value ? value.slice(0, 12) + '…' : '-');

onMounted(loadAll);
</script>

<style scoped>
.studio-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.studio-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.studio-title h2 {
  margin: 0;
  font-size: 18px;
}

.studio-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.overview-card,
.tabs-card {
  margin-top: 8px;
}

.active-run {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.active-progress {
  flex: 1;
}

.tab-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.tab-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}

.section-title {
  margin: 16px 0 8px;
  font-size: 14px;
}

.empty-tip {
  margin: 12px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.error-text {
  color: var(--el-color-danger);
  font-size: 12px;
}

.muted {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.mono {
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-xs);
}

.form-tip {
  margin: 6px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
</style>
