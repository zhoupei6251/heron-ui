import type { ProductionStatus, ProductionTask } from '@/api/heron/production/types';

export const isProductionActive = (status: ProductionStatus) =>
  status === 'queued' || status === 'running' || status === 'cancelling';

export const canRetryStage = (status: ProductionStatus, retryable?: boolean) =>
  (status === 'failed' || status === 'cancelled') && retryable === true;

export function productionNextStep(run: ProductionTask) {
  const tasks = run.runTasks || [];
  if (run.status === 'succeeded') return run.versionId ? '已生成版本，可查看成品与审核结果。' : '生产完成，请在项目中核对产物。';
  if (run.status === 'cancelling') return '正在等待执行器停止，暂时无法重试。';
  if (run.status === 'failed' || run.status === 'cancelled') {
    if (run.errorCode === 'external_outcome_unknown' || tasks.some(task => task.errorCode === 'external_outcome_unknown')) {
      return '外部调用结果未确认，请人工核查调用记录，避免重复执行。';
    }
    const retry = tasks.find(task => canRetryStage(run.status, task.retryable));
    return retry ? `请先核对失败记录，可从「${retry.nodeLabel || retry.nodeKey}」重试。` : '没有可重试的阶段，请核对输入与失败记录后人工处理。';
  }
  const running = tasks.filter(task => task.status === 'running');
  if (running.length) return `正在执行 ${running.map(task => task.nodeLabel || task.nodeKey).join('、')}`;
  const wait = tasks.find(task => task.status === 'retry_wait');
  if (wait) return `「${wait.nodeLabel || wait.nodeKey}」正在等待系统重试。`;
  const ready = tasks.filter(task => task.status === 'ready');
  return ready.length ? `已就绪 ${ready.map(task => task.nodeLabel || task.nodeKey).join('、')}` : '等待下一条阶段回执。';
}

export const productionStatusText: Record<ProductionStatus, string> = {
  queued: '排队中',
  running: '执行中',
  cancelling: '取消中',
  succeeded: '已完成',
  failed: '失败',
  cancelled: '已取消'
};

export const productionStatusTag: Record<ProductionStatus, 'primary' | 'success' | 'info' | 'warning' | 'danger'> = {
  queued: 'info',
  running: 'primary',
  cancelling: 'warning',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'info'
};

/** 执行队列 / 证据来源展示文案；API 枚举值不变。 */
export const productionBizText: Record<string, string> = {
  news_explainer: '新闻证据',
  data_board: '数据证据',
  trend_insight: '趋势证据',
  knowledge_explainer: '知识证据',
  vibe_video: 'Vibe 知识视频',
  music_video: '音乐视频',
  article_line: '图文共享执行'
};
