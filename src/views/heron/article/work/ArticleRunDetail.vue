<template>
  <section class="run-detail">
    <div class="heading">
      <strong>任务 {{ runId }} · {{ detail ? productionStatusText[detail.status] : '阶段详情' }}</strong>
      <el-button
        v-if="detail?.status === 'succeeded' && detail.versionId"
        v-hasPermi="['heron:articleReview:query']" type="primary" size="small" @click="emit('preview', detail.versionId)"
      >预览本次成稿</el-button>
      <el-button
        v-if="detail && ['queued', 'running'].includes(detail.status)"
        v-hasPermi="['heron:articleProject:edit']" type="danger" plain size="small" :loading="busy" @click="cancel"
      >取消生产</el-button>
    </div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" />
    <template v-if="detail">
      <el-alert v-if="detail.errorReason || detail.errorCode" :title="detail.errorReason || detail.errorCode" type="warning" :closable="false" />
      <p>{{ productionNextStep(detail) }}</p>
      <p v-if="detail.runTasks?.length" class="hint">
        共 {{ detail.runTasks.length }} 个阶段，已成功 {{ detail.runTasks.filter(task => task.status === 'succeeded').length }} 个
        · 开始 {{ utcText(detail.startedAt) }} · 结束 {{ utcText(detail.finishedAt) }}
      </p>
      <p v-if="isProductionActive(detail.status)" class="hint">当前任务每 5 秒自动刷新，阶段状态以服务端回执为准。</p>
      <el-table :data="detail.runTasks || []" border size="small" empty-text="暂无阶段记录">
        <el-table-column prop="sequence" label="#" width="48" />
        <el-table-column label="阶段" min-width="160">
          <template #default="{ row }">
            <div>{{ row.nodeLabel || row.nodeKey }}</div>
            <div class="hint">{{ row.nodeDescription || row.nodeKey }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="100">
          <template #default="{ row }">
            {{ runTaskStatusText[row.status] || row.status }}
            <div v-if="row.nextRetryAt">下次重试 {{ utcText(row.nextRetryAt) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="阶段耗时" width="96"><template #default="{ row }">{{ elapsed(row as RunTask) }}</template></el-table-column>
        <el-table-column label="尝试历史" width="90">
          <template #default="{ row }">
            <el-button link type="primary" :aria-label="`查看${row.nodeLabel || row.nodeKey}尝试历史`" @click="openTask(row as RunTask)">
              {{ row.attemptCount }}/{{ row.maxAttempts }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="输入 / 输出指纹" min-width="150">
          <template #default="{ row }">
            <div class="hint">{{ row.inputHash?.slice(0, 16) || '—' }}</div>
            <div class="hint">{{ row.outputHash?.slice(0, 16) || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="异常与恢复" min-width="180">
          <template #default="{ row }">
            {{ row.errorReason || row.errorCode || '—' }}
            <el-button
              v-if="canRetryStage(detail.status, row.retryable)"
              v-hasPermi="['heron:articleProject:generate']" link type="primary" :loading="busy" @click="retry(row as RunTask)"
            >重试此阶段</el-button>
          </template>
        </el-table-column>
      </el-table>
      <h4>外部调用（{{ detail.usage?.length ?? 0 }}）</h4>
      <el-table :data="detail.usage || []" border size="small" empty-text="暂未收到调用记录">
        <el-table-column prop="provider" label="提供方" min-width="120" />
        <el-table-column prop="model" label="模型" min-width="160" />
        <el-table-column prop="status" label="状态" min-width="90" />
        <el-table-column label="输入 / 输出 Token" min-width="150">
          <template #default="{ row }">{{ row.inputTokens ?? '未知' }} / {{ row.outputTokens ?? '未知' }}</template>
        </el-table-column>
        <el-table-column label="耗时（ms）" min-width="110"><template #default="{ row }">{{ row.elapsedMs ?? '—' }}</template></el-table-column>
      </el-table>
    </template>
    <el-skeleton v-else-if="!error" :rows="3" animated />
    <el-dialog v-model="taskVisible" title="阶段尝试历史" width="min(92vw, 880px)" append-to-body destroy-on-close>
      <el-skeleton v-if="taskLoading" :rows="3" animated />
      <template v-else-if="taskDetail">
        <strong>{{ taskDetail.task.nodeKey }} · {{ taskDetail.task.executorKey }}</strong>
        <el-alert
          v-if="taskVerdict"
          :title="`审核终态：${verdictLabels[taskVerdict.state] || taskVerdict.state}`"
          :type="verdictTag(taskVerdict.state)" :closable="false" class="verdict"
        >
          <div>{{ taskVerdict.reason }}</div>
          <div>阻断 {{ taskVerdict.blockingIssues ?? 0 }} 项 · 非阻断建议 {{ taskVerdict.warningIssues ?? 0 }} 项</div>
          <ul v-if="taskVerdict.nextActions?.length">
            <li v-for="action in taskVerdict.nextActions" :key="action">{{ action }}</li>
          </ul>
        </el-alert>
        <el-table :data="taskDetail.attempts" size="small" border empty-text="该阶段尚无尝试记录">
          <el-table-column prop="attemptNo" label="#" width="42" />
          <el-table-column prop="status" label="状态" min-width="90" />
          <el-table-column label="模型 / 执行器" min-width="140"><template #default="{ row }">{{ row.model || row.executorKey }}</template></el-table-column>
          <el-table-column prop="promptVersion" label="提示词版本" min-width="105" />
          <el-table-column label="耗时（ms）" min-width="100"><template #default="{ row }">{{ row.elapsedMs ?? '—' }}</template></el-table-column>
          <el-table-column label="失败原因" min-width="180"><template #default="{ row }">{{ row.errorReason || row.errorCode || '—' }}</template></el-table-column>
        </el-table>
        <details v-if="taskDetail.task.inputSnapshot"><summary>本阶段输入快照</summary><pre>{{ taskDetail.task.inputSnapshot }}</pre></details>
        <details v-if="taskDetail.task.outputSnapshot"><summary>本阶段输出快照</summary><pre>{{ taskDetail.task.outputSnapshot }}</pre></details>
      </template>
      <p v-else>未能读取本次生产的阶段记录，请关闭后重试。</p>
    </el-dialog>
  </section>
</template>

<script setup name="ArticleRunDetail" lang="ts">
import { useDocumentVisibility } from '@vueuse/core';
import { cancelProduction, getProduction } from '@/api/heron/production';
import type { ProductionTask } from '@/api/heron/production/types';
import { getRunTask, retryRunTask } from '@/api/heron/run';
import type { RunTask, RunTaskDetail } from '@/api/heron/run/types';
import modal from '@/plugins/modal';
import { utcText } from '../../shared/heron-time';
import { canRetryStage, isProductionActive, productionNextStep, productionStatusText } from '../../video/production/task-state';
import { runTaskStatusText } from '../../video/project/status';

const props = defineProps<{ projectId: string; runId: string }>();
const emit = defineEmits<{ updated: [run: ProductionTask]; preview: [versionId: string] }>();
const detail = ref<ProductionTask>();
const error = ref('');
const busy = ref(false);
const taskDetail = ref<RunTaskDetail>();
const taskVisible = ref(false);
const taskLoading = ref(false);
interface GateVerdict {
  state: string;
  reason?: string;
  nextActions?: string[];
  blockingIssues?: number;
  warningIssues?: number;
}
const verdictLabels: Record<string, string> = {
  READY: '可发布 READY', READY_WITH_WARNINGS: '可发布·带警告 READY_WITH_WARNINGS',
  NEEDS_REVIEW: '需人工复核 NEEDS_REVIEW', BLOCKED: '阻断 BLOCKED'
};
const verdictTag = (state?: string): 'success' | 'warning' | 'error' => state === 'READY' ? 'success'
  : state === 'READY_WITH_WARNINGS' || state === 'NEEDS_REVIEW' ? 'warning' : 'error';
const taskVerdict = computed<GateVerdict | null>(() => {
  const raw = taskDetail.value?.task.outputSnapshot;
  if (!raw) return null;
  try {
    const verdict = JSON.parse(raw)?.verdict;
    return verdict && typeof verdict.state === 'string' ? verdict as GateVerdict : null;
  } catch {
    return null;
  }
});
let taskRequest = 0;
const openTask = async (row: RunTask) => {
  const request = ++taskRequest;
  taskLoading.value = true;
  taskVisible.value = true;
  taskDetail.value = undefined;
  try {
    const { data } = await getRunTask(row.id);
    if (request === taskRequest && data?.task && String(data.task.id) === String(row.id)
      && String(data.task.runId) === String(props.runId) && String(data.task.projectId) === String(props.projectId)) {
      taskDetail.value = data;
    }
  } finally {
    if (request === taskRequest) taskLoading.value = false;
  }
};
const active = ref(true);
const visibility = useDocumentVisibility();
onActivated(() => { active.value = true; });
onDeactivated(() => { active.value = false; taskVisible.value = false; });

const elapsed = (task: RunTask) => {
  if (!task.startedAt) return '—';
  const utc = (date: string) => Date.parse(date.replace(' ', 'T').replace(/Z?$/, 'Z'));
  const end = task.finishedAt ? utc(task.finishedAt) : task.status === 'running' ? Date.now() : NaN;
  const ms = end - utc(task.startedAt);
  return Number.isFinite(ms) && ms >= 0 ? `${(ms / 1000).toFixed(1)} 秒` : '—';
};

// 每次只向任务详情取一次快照。离开页面、切换任务或发起操作时丢弃旧回执。
watch([active, visibility, busy], ([enabled, state, submitting], _, onCleanup) => {
  if (!enabled || state === 'hidden' || submitting) return;
  let stale = false;
  let timer: number | undefined;
  onCleanup(() => {
    stale = true;
    window.clearTimeout(timer);
  });
  const refresh = async () => {
    try {
      const { data } = await getProduction(props.runId);
      if (stale) return;
      if (data?.bizType !== 'article_line' || String(data.bizId) !== String(props.projectId) || String(data.id) !== String(props.runId)) {
        error.value = '任务与图文项目不匹配，请刷新运行历史。';
        return;
      }
      error.value = '';
      detail.value = data;
      emit('updated', data);
      if (isProductionActive(data.status)) timer = window.setTimeout(refresh, 5000);
    } catch {
      if (!stale) error.value = '任务详情加载失败，已暂停自动刷新。请点击刷新重试。';
    }
  };
  void refresh();
}, { immediate: true });

const retry = async (task: RunTask) => {
  if (busy.value || !detail.value || !canRetryStage(detail.value.status, task.retryable)) return;
  busy.value = true;
  try {
    await retryRunTask(task.id);
    modal.msgSuccess('阶段已重新排队');
  } finally {
    busy.value = false;
  }
};

const cancel = async () => {
  if (busy.value) return;
  const confirmed = await modal.confirm(`确认取消生产任务 ${props.runId}？执行中的任务要等到后端停止后才会显示已取消。`).catch(() => false);
  if (!confirmed) return;
  busy.value = true;
  try {
    await cancelProduction(props.runId);
    modal.msgSuccess('已提交取消请求');
  } finally {
    busy.value = false;
  }
};
</script>

<style scoped>
.run-detail { margin-top: 18px; }
.heading { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.hint { color: var(--el-text-color-regular); font-size: 12px; }
.verdict { margin: 10px 0 12px; }
summary { margin-top: 12px; cursor: pointer; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 38vh; overflow: auto; }
</style>
