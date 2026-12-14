<template>
  <div class="p-2 app-container heron-project-page">
    <div class="search-wrap">
      <el-card shadow="hover" class="search-panel">
        <template #header>
          <div class="panel-heading"><h3>筛选条件</h3></div>
        </template>
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item label="标题" prop="title">
            <el-input v-model="queryParams.title" placeholder="请输入项目标题" clearable @keyup.enter="handleQuery" />
          </el-form-item>
          <el-form-item label="状态" prop="status">
            <el-select v-model="queryParams.status" placeholder="全部状态" clearable class="w-[150px]">
              <el-option v-for="(label, value) in projectStatusText" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
          <el-form-item label="来源" prop="originType">
            <el-select v-model="queryParams.originType" placeholder="全部来源" clearable class="w-[150px]">
              <el-option v-for="(label, value) in originText" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
            <el-button icon="Refresh" @click="resetQuery">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>

    <el-card shadow="hover" class="table-panel">
      <template #header>
        <div class="toolbar-shell">
          <div class="table-heading">
            <h3>视频项目</h3>
            <p>一个项目多条 Run；每条 Run 冻结自己的输入。点开工作室查看当前版本与运行历史。</p>
          </div>
          <div class="toolbar-actions">
            <el-button v-hasPermi="['heron:project:add']" type="primary" plain icon="Plus" @click="openCreate">
              新建视频项目
            </el-button>
            <el-button icon="Refresh" circle @click="getList" />
          </div>
        </div>
      </template>

      <el-table v-loading="loading" border class="data-table" :data="projects">
        <el-table-column label="项目" min-width="260">
          <template #default="{ row }">
            <div class="project-title">{{ row.title }}</div>
            <div class="project-topic">{{ row.topic || '未填写选题' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="110" align="center">
          <template #default="{ row }">{{ originText[row.originType] || row.originType }}</template>
        </el-table-column>
        <el-table-column label="状态" width="170" align="center">
          <template #default="{ row }">
            <el-tag :type="projectStatusTag[row.status] || 'info'">
              {{ projectStatusText[row.status] || row.status }}
            </el-tag>
            <div v-if="row.activeRunStatus" class="run-hint">
              {{ runStatusText[row.activeRunStatus] || row.activeRunStatus }}
              <span v-if="row.activeRunStage">· {{ row.activeRunStage }}</span>
            </div>
            <el-progress
              v-if="row.activeRunStatus === 'running'"
              :percentage="row.activeRunProgress || 0"
              :show-text="false"
              class="run-progress"
            />
          </template>
        </el-table-column>
        <el-table-column label="当前版本" width="120" align="center">
          <template #default="{ row }">
            <span v-if="row.currentVersionId" class="mono">{{ row.currentVersionId }}</span>
            <span v-else>未产出</span>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" width="170" align="center">
          <template #default="{ row }">{{ timeText(row.updateTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="230" align="center" class-name="small-padding fixed-width">
          <template #default="{ row }">
            <el-button link type="primary" icon="VideoCamera" @click="openStudio(row as VideoProject)">工作室</el-button>
            <el-button
              v-hasPermi="['heron:project:generate']"
              link
              type="primary"
              icon="VideoPlay"
              :disabled="row.activeRunStatus === 'queued' || row.activeRunStatus === 'running'"
              @click="openRun(row as VideoProject)"
            >
              发起运行
            </el-button>
            <el-button v-hasPermi="['heron:project:edit']" link type="primary" icon="Edit" @click="openEdit(row as VideoProject)">
              编辑
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </el-card>

    <el-dialog v-model="dialog.visible" :title="dialog.title" width="680px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="项目标题" prop="title">
          <el-input v-model="form.title" placeholder="这条视频讲什么" maxlength="200" />
        </el-form-item>
        <el-form-item label="选题与证据" prop="topic">
          <el-input
            v-model="form.topic"
            type="textarea"
            :rows="3"
            placeholder="核心问题、必须讲清楚的事实、证据入口"
            maxlength="4000"
          />
        </el-form-item>
        <el-form-item label="来源" prop="originType">
          <el-select v-model="form.originType" class="w-full">
            <el-option v-for="(label, value) in originText" :key="value" :label="label" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="form.originType !== 'manual'" label="来源引用" prop="originRefId">
          <el-input v-model="form.originRefId" placeholder="候选或研究记录 ID" />
        </el-form-item>
        <el-form-item label="项目备注" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="制作偏好、运营标签" maxlength="2000" />
        </el-form-item>
        <el-form-item label="输出规格">
          <div class="spec-row">
            <el-select v-model="spec.aspectRatio" class="w-[120px]">
              <el-option label="9:16" value="9:16" />
              <el-option label="16:9" value="16:9" />
              <el-option label="1:1" value="1:1" />
            </el-select>
            <el-select v-model="spec.narration" class="w-[140px]">
              <el-option label="无旁白" value="none" />
              <el-option label="有旁白" value="voiceover" />
            </el-select>
            <el-checkbox v-model="spec.subtitles">字幕</el-checkbox>
          </div>
          <p class="form-tip">默认 9:16、无旁白；规格会写入项目默认配置，不改变已运行 Run 的冻结输入。</p>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="buttonLoading" type="primary" @click="submitForm">确 定</el-button>
          <el-button @click="dialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="runDialog.visible" title="发起项目运行" width="480px" append-to-body>
      <el-descriptions v-if="runDialog.project" :column="1" border>
        <el-descriptions-item label="项目">{{ runDialog.project.title }}</el-descriptions-item>
        <el-descriptions-item label="当前状态">
          {{ projectStatusText[runDialog.project.status] || runDialog.project.status }}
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
          <el-button @click="runDialog.visible = false">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronVideoProject" lang="ts">
import type { ProjectOutputSpec, ProjectRunForm, VideoProject, VideoProjectForm, VideoProjectQuery } from '@/api/heron/project/types';
import { addVideoProject, createProjectRun, getVideoProject, listVideoProject, updateVideoProject } from '@/api/heron/project';
import modal from '@/plugins/modal';
import { utcText } from '../../shared/heron-time';
import { originText, projectStatusTag, projectStatusText, runKindText, runStatusText } from './status';

const timeText = utcText;
const loading = ref(false);
const runLoading = ref(false);
const buttonLoading = ref(false);
const projects = ref<VideoProject[]>([]);
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const formRef = ref<ElFormInstance>();
const router = useRouter();

const queryParams = reactive<VideoProjectQuery>({
  pageNum: 1,
  pageSize: 10,
  title: '',
  status: '',
  originType: ''
});

const defaultSpec = (): ProjectOutputSpec => ({ aspectRatio: '9:16', narration: 'none', subtitles: true });
const spec = reactive<ProjectOutputSpec>(defaultSpec());
const dialog = reactive({ visible: false, title: '' });
const runDialog = reactive<{ visible: boolean; project?: VideoProject }>({ visible: false });
const runForm = reactive<ProjectRunForm>({ runKind: 'initial' });

const form = reactive<VideoProjectForm>({
  title: '',
  topic: '',
  description: '',
  originType: 'manual',
  originRefId: undefined,
  projectConfig: undefined,
  revision: undefined
});

const rules = {
  title: [
    { required: true, message: '项目标题不能为空', trigger: 'blur' },
    { max: 200, message: '项目标题不能超过 200 字', trigger: 'blur' }
  ],
  topic: [{ max: 4000, message: '选题不能超过 4000 字', trigger: 'blur' }],
  description: [{ max: 2000, message: '项目备注不能超过 2000 字', trigger: 'blur' }]
};

const getList = async () => {
  loading.value = true;
  try {
    const res = await listVideoProject(queryParams);
    projects.value = res.data?.rows || [];
    total.value = res.data?.total || 0;
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  getList();
};

const resetQuery = () => {
  queryParams.title = '';
  queryParams.status = '';
  queryParams.originType = '';
  handleQuery();
};

const resetForm = () => {
  Object.assign(form, {
    id: undefined,
    title: '',
    topic: '',
    description: '',
    originType: 'manual',
    originRefId: undefined,
    projectConfig: undefined,
    revision: undefined
  });
  Object.assign(spec, defaultSpec());
  formRef.value?.clearValidate();
};

const openCreate = () => {
  resetForm();
  dialog.title = '新建视频项目';
  dialog.visible = true;
};

const openEdit = async (row: VideoProject) => {
  resetForm();
  const res = await getVideoProject(row.id);
  const detail = res.data;
  Object.assign(form, {
    id: detail.id,
    title: detail.title,
    topic: detail.topic || '',
    description: detail.description || '',
    originType: detail.originType,
    originRefId: detail.originRefId,
    projectConfig: detail.projectConfig,
    revision: detail.revision
  });
  try {
    const parsed = detail.projectConfig ? JSON.parse(detail.projectConfig) : {};
    Object.assign(spec, defaultSpec(), {
      aspectRatio: parsed.aspectRatio || '9:16',
      narration: parsed.narration || 'none',
      subtitles: parsed.subtitles !== false
    });
  } catch {
    Object.assign(spec, defaultSpec());
  }
  dialog.title = '编辑视频项目';
  dialog.visible = true;
};

const submitForm = () => {
  formRef.value?.validate(async (valid: boolean) => {
    if (!valid) return;
    buttonLoading.value = true;
    try {
      const payload: VideoProjectForm = {
        ...form,
        projectConfig: JSON.stringify(spec),
        revision: form.id ? form.revision : undefined
      };
      if (form.id) {
        await updateVideoProject(payload);
      } else {
        await addVideoProject(payload);
      }
      modal.msgSuccess('保存成功');
      dialog.visible = false;
      await getList();
    } finally {
      buttonLoading.value = false;
    }
  });
};

const openStudio = (row: VideoProject) => {
  router.push({ path: '/heron/project-studio', query: { projectId: String(row.id) } });
};

const openRun = (row: VideoProject) => {
  runDialog.project = row;
  runForm.runKind = 'initial';
  runForm.requestKey = undefined;
  runDialog.visible = true;
};

const submitRun = async () => {
  if (!runDialog.project) return;
  runLoading.value = true;
  try {
    const res = await createProjectRun(runDialog.project.id, { ...runForm });
    modal.msgSuccess(`已发起 Run #${res.data?.runNo ?? ''}`);
    runDialog.visible = false;
    await getList();
  } finally {
    runLoading.value = false;
  }
};

onMounted(getList);
</script>

<style scoped>
.project-title {
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.project-topic {
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.run-hint {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.run-progress {
  margin-top: 6px;
}

.spec-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.form-tip {
  margin: 6px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.mono {
  font-family: var(--app-font-mono);
  font-size: var(--app-font-size-xs);
}
</style>
