<template>
  <section class="run-detail">
    <div class="heading">
      <strong>任务 {{ runId }} · {{ detail ? productionStatusText[detail.status] : '阶段详情' }}</strong>
      <el-button
        v-if="detail && ['queued', 'running'].includes(detail.status)"
        v-hasPermi="['heron:articleProject:edit']" type="danger" plain size="small" :loading="busy" @click="cancel"
      >取消生产</el-button>
    </div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" />
    <template v-if="detail">
      <el-alert v-if="detail.errorReason || detail.errorCode" :title="detail.errorReason || detail.errorCode" type="warning" :closable="false" />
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
        <el-table-column label="尝试" width="70"><template #default="{ row }">{{ row.attemptCount }}/{{ row.maxAttempts }}</template></el-table-column>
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
              v-if="row.retryable && ['failed', 'cancelled'].includes(detail.status)"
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
  </section>
</template>

<script setup name="ArticleRunDetail" lang="ts">
import { useDocumentVisibility } from '@vueuse/core';
import { cancelProduction, getProduction } from '@/api/heron/production';
import type { ProductionTask } from '@/api/heron/production/types';
import { retryRunTask } from '@/api/heron/run';
import type { RunTask } from '@/api/heron/run/types';
import modal from '@/plugins/modal';
import { utcText } from '../../shared/heron-time';
import { isProductionActive, productionStatusText } from '../../video/production/task-state';
import { runTaskStatusText } from '../../video/project/status';

const props = defineProps<{ projectId: string; runId: string }>();
const emit = defineEmits<{ updated: [run: ProductionTask] }>();
const detail = ref<ProductionTask>();
const error = ref('');
const busy = ref(false);
const active = ref(true);
const visibility = useDocumentVisibility();
onActivated(() => { active.value = true; });
onDeactivated(() => { active.value = false; });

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
      if (data?.bizType !== 'article_v3' || String(data.bizId) !== String(props.projectId) || String(data.id) !== String(props.runId)) {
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
  if (busy.value || !task.retryable) return;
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
</style>
