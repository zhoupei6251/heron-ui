import type { ProductionStatus } from '@/api/heron/production/types';

export const isProductionActive = (status: ProductionStatus) =>
  status === 'queued' || status === 'running' || status === 'cancelling';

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
  article_v3: '图文 V3 共享执行'
};
