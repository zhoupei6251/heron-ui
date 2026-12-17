<template>
  <div class="p-2 app-container">
    <el-card shadow="hover">
      <template #header>
        <div class="toolbar">
          <div><h3>图文发布</h3><p>Prepare 冻结载荷；Submit 只执行一次；UNKNOWN 只能对账或人工处置，不自动重发。</p></div>
          <div class="actions">
            <el-select v-model="projectId" filterable placeholder="选择项目" class="w-[280px]" @change="loadAll">
              <el-option v-for="p in projects" :key="p.id" :label="p.title" :value="p.id" />
            </el-select>
            <el-button v-hasPermi="['heron:articlePublish:prepare']" type="primary" plain icon="Plus" :disabled="loading || !versions.length" @click="prepareVisible = true">准备发布</el-button>
            <el-button icon="Refresh" circle @click="loadAll" />
          </div>
        </div>
      </template>

      <el-alert v-if="selectedVersion" type="info" :closable="false" class="mb-3" :title="`当前查看 v${selectedVersion.versionNo} 的发布记录`">
        <el-button link type="primary" @click="selectedVersion = undefined">查看全部版本</el-button>
      </el-alert>
      <el-table v-loading="loading" :data="visibleAttempts" border>
        <el-table-column prop="versionId" label="版本 ID" min-width="190" />
        <el-table-column label="尝试" min-width="230">
          <template #default="{ row }"><div class="mono">{{ row.id }}</div><div class="muted">{{ row.requestId }}</div></template>
        </el-table-column>
        <el-table-column prop="accountAlias" label="账号" width="140" />
        <el-table-column label="状态" width="150"><template #default="{ row }"><el-tag :type="tagType(row.status)">{{ row.status }}</el-tag></template></el-table-column>
        <el-table-column prop="title" label="标题" min-width="260" show-overflow-tooltip />
        <el-table-column prop="errorCode" label="错误码" width="150" />
        <el-table-column label="准备时间" width="180"><template #default="{ row }">{{ timeText(row.preparedAt) }}</template></el-table-column>
        <el-table-column label="操作" width="280" align="center">
          <template #default="{ row }">
            <el-button v-if="row.status === 'PREPARED'" v-hasPermi="['heron:articlePublish:submit']" link type="primary" @click="submit(row as PublishAttempt)">提交</el-button>
            <el-button v-if="['UNKNOWN','SUBMITTING'].includes(row.status)" v-hasPermi="['heron:articlePublish:reconcile']" link type="primary" @click="reconcile(row as PublishAttempt)">对账</el-button>
            <el-button v-if="['UNKNOWN','SUBMITTING','FAILED','RECONCILING'].includes(row.status)" v-hasPermi="['heron:articlePublish:resolve']" link type="warning" @click="openResolve(row as PublishAttempt)">人工处置</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="prepareVisible" title="准备发布载荷" width="620px">
      <el-form :model="prepareForm" label-width="110px">
        <el-form-item label="稿件版本"><el-select v-model="prepareForm.versionId" class="w-full"><el-option v-for="v in versions" :key="v.id" :label="`v${v.versionNo} · ${short(v.contentSha256)}`" :value="v.id" /></el-select></el-form-item>
        <el-form-item label="头条账号"><el-input v-model="prepareForm.accountAlias" placeholder="toutiao-main" /></el-form-item>
      </el-form>
      <el-alert type="warning" :closable="false" title="Prepare 要求 QualityDecision 为 PUBLISH_READY，并冻结标题、正文、封面与账号。" />
      <template #footer><el-button @click="prepareVisible = false">取消</el-button><el-button type="primary" @click="prepare">生成 PREPARED</el-button></template>
    </el-dialog>

    <el-dialog v-model="resolveVisible" title="人工处置发布尝试" width="620px">
      <el-form :model="resolveForm" label-width="110px">
        <el-form-item label="已发布"><el-switch v-model="resolveForm.published" /></el-form-item>
        <el-form-item v-if="resolveForm.published" label="externalId"><el-input v-model="resolveForm.externalId" placeholder="头条文章 ID" /></el-form-item>
        <el-form-item v-if="resolveForm.published" label="URL"><el-input v-model="resolveForm.url" placeholder="https://www.toutiao.com/article/..." /></el-form-item>
        <el-form-item label="原因"><el-input v-model="resolveForm.reason" type="textarea" :rows="4" placeholder="必须写明依据和谁确认" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="resolveVisible = false">取消</el-button><el-button type="primary" @click="submitResolve">写入处置</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="HeronArticlePublish" lang="ts">
import {
  getArticleProject, listArticleProjects, listArticleVersions, listPublishAttempts, preparePublish,
  reconcilePublish, resolvePublish, submitPublish
} from '@/api/heron/article';
import type { ArticleProject, ArticleVersion, PublishAttempt } from '@/api/heron/article/types';
import { utcText } from '../../shared/heron-time';
import modal from '@/plugins/modal';

const timeText = utcText;
const loading = ref(false);
const projects = ref<ArticleProject[]>([]);
const versions = ref<ArticleVersion[]>([]);
const attempts = ref<PublishAttempt[]>([]);
const selectedVersion = ref<ArticleVersion>();
const visibleAttempts = computed(() => selectedVersion.value
  ? attempts.value.filter(row => String(row.versionId) === String(selectedVersion.value?.id))
  : attempts.value);
const route = useRoute();
const projectId = ref<string | number>('');
const prepareVisible = ref(false);
const resolveVisible = ref(false);
const prepareForm = reactive<Record<string, any>>({ versionId: '', accountAlias: 'toutiao-main' });
const resolveForm = reactive<Record<string, any>>({ attemptId: '', published: true, externalId: '', url: '', reason: '' });

const short = (v?: string) => (v ? `${v.slice(0, 10)}…${v.slice(-6)}` : '-');
const tagType = (status: string) => status === 'PUBLISHED' ? 'success' : status === 'UNKNOWN' ? 'warning' : status === 'FAILED' ? 'danger' : 'info';

const loadProjects = async () => {
  const res = await listArticleProjects({ pageNum: 1, pageSize: 100 });
  projects.value = res.data?.rows || [];
};

let loadNo = 0;
const loadAll = async () => {
  if (!projectId.value) return;
  const request = ++loadNo;
  const id = projectId.value;
  const requested = String(route.query.projectId) === String(id) ? route.query.versionId : undefined;
  versions.value = [];
  attempts.value = [];
  selectedVersion.value = undefined;
  prepareForm.versionId = '';
  loading.value = true;
  try {
    const [v, a] = await Promise.all([listArticleVersions(id), listPublishAttempts(id)]);
    if (request !== loadNo || id !== projectId.value) return;
    versions.value = v.data || [];
    attempts.value = a.data || [];
    selectedVersion.value = versions.value.find(v => String(v.id) === requested);
    if (requested && !selectedVersion.value) return modal.msgWarning('指定的稿件版本不属于当前项目，请重新核对版本');
    prepareForm.versionId = (selectedVersion.value || versions.value[0])?.id || '';
  } finally {
    if (request === loadNo) loading.value = false;
  }
};

const prepare = async () => {
  if (!prepareForm.versionId || !prepareForm.accountAlias) return modal.msgWarning('版本和账号不能为空');
  await preparePublish(prepareForm.versionId, prepareForm.accountAlias);
  prepareVisible.value = false;
  modal.msgSuccess('发布载荷已冻结');
  await loadAll();
};

const submit = async (row: PublishAttempt) => {
  await modal.confirm(`真实提交到头条？requestId=${row.requestId}\n提交只执行一次，结果不明会进入 UNKNOWN。`);
  const res = await submitPublish(row.id);
  modal.msgSuccess(`提交结果：${res.data.status}`);
  await loadAll();
};

const reconcile = async (row: PublishAttempt) => {
  const res = await reconcilePublish(row.id);
  modal.msgSuccess(`对账结果：${res.data.status}`);
  await loadAll();
};

const openResolve = (row: PublishAttempt) => {
  resolveForm.attemptId = row.id;
  resolveForm.published = true;
  resolveForm.externalId = row.externalId || '';
  resolveForm.url = '';
  resolveForm.reason = '';
  resolveVisible.value = true;
};

const submitResolve = async () => {
  if (!resolveForm.reason) return modal.msgWarning('人工处置必须写原因');
  await resolvePublish(resolveForm.attemptId, {
    published: resolveForm.published, externalId: resolveForm.published ? resolveForm.externalId : null,
    url: resolveForm.published ? resolveForm.url : null, reason: resolveForm.reason
  });
  resolveVisible.value = false;
  modal.msgSuccess('处置已记录');
  await loadAll();
};

watch(() => route.fullPath, async path => {
  if (!route.path.endsWith('/article-publish')) return;
  const requested = route.query.projectId;
  prepareVisible.value = false;
  resolveVisible.value = false;
  await loadProjects();
  if (path !== route.fullPath || typeof requested !== 'string' || !/^[1-9]\d{0,18}$/.test(requested)) return;
  if (!projects.value.some(p => String(p.id) === requested)) {
    const { data } = await getArticleProject(requested);
    if (!data || path !== route.fullPath) return;
    projects.value.unshift(data);
  }
  projectId.value = requested;
  await loadAll();
}, { immediate: true });
</script>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.toolbar h3 { margin: 0 0 4px; }
.toolbar p { margin: 0; color: #6b7280; font-size: 13px; }
.actions { display: flex; gap: 8px; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.muted { color: #6b7280; font-size: 12px; }
</style>
