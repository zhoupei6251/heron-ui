import type { VideoProjectOrigin, VideoProjectStatus, RunKind } from '@/api/heron/project/types';
import type { ProductionStatus } from '@/api/heron/production/types';

export const projectStatusText: Record<VideoProjectStatus, string> = {
  draft: '草稿',
  ready: '就绪',
  running: '生产中',
  review_required: '待审片',
  completed: '已完成',
  archived: '已归档'
};

export const projectStatusTag: Record<VideoProjectStatus, 'primary' | 'success' | 'info' | 'warning' | 'danger'> = {
  draft: 'info',
  ready: 'warning',
  running: 'primary',
  review_required: 'warning',
  completed: 'success',
  archived: 'info'
};

export const originText: Record<VideoProjectOrigin, string> = {
  manual: '手工选题',
  candidate: '新闻候选',
  research: '研究结论',
  scheduled: '定时选题'
};

export const runStatusText: Record<ProductionStatus, string> = {
  queued: '排队中',
  running: '执行中',
  cancelling: '取消中',
  succeeded: '已成功',
  failed: '失败',
  cancelled: '已取消'
};

export const runStatusTag: Record<ProductionStatus, 'primary' | 'success' | 'info' | 'warning' | 'danger'> = {
  queued: 'info',
  running: 'primary',
  cancelling: 'warning',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'info'
};

export const runKindText: Record<RunKind, string> = {
  initial: '首次',
  rerun: '重制',
  repair: '修复',
  variation: '变体'
};

export const runTaskStatusText: Record<string, string> = {
  blocked: '阻塞',
  ready: '就绪',
  queued: '排队中',
  running: '执行中',
  retry_wait: '等待重试',
  succeeded: '成功',
  failed: '失败',
  skipped: '已跳过',
  cancelling: '取消中',
  cancelled: '已取消'
};

export const runTaskStatusTag: Record<string, 'primary' | 'success' | 'info' | 'warning' | 'danger'> = {
  blocked: 'info',
  ready: 'warning',
  queued: 'info',
  running: 'primary',
  retry_wait: 'warning',
  succeeded: 'success',
  failed: 'danger',
  skipped: 'info',
  cancelling: 'warning',
  cancelled: 'info'
};

export const assetTypeText: Record<string, string> = {
  CHARACTER: '角色',
  SCENE: '场景',
  PROP: '道具',
  STYLE: '风格',
  BGM: 'BGM',
  VOICE: '配音'
};

export const selectionModeText: Record<string, string> = {
  AUTO: '自动',
  PREFERRED: '偏好',
  PINNED: '锁定'
};
