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

export const productionBizText: Record<string, string> = {
  news_explainer: '文稿解说',
  data_board: '数据看板',
  trend_insight: '趋势洞察',
  knowledge_explainer: '知识解释',
  vibe_video: 'Vibe 知识视频',
  music_video: '音乐视频'
};
