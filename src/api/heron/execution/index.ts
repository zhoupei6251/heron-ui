import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ExecutionEvent,
  ExecutionGraph,
  ExecutionTask,
  ExecutionTaskDetail,
  ProductionTask
} from './types';

/** 共享 Run 查询：图文与视频共用同一组状态、Attempt、Event 与依赖。 */
export const getProductionTask = (runId: string | number): AxiosPromise<ProductionTask> =>
  request({ url: `/heron/production/${runId}`, method: 'get' });

export const getRunGraph = (runId: string | number): AxiosPromise<ExecutionGraph> =>
  request({ url: `/heron/runs/${runId}/graph`, method: 'get' });

export const listRunTasks = (runId: string | number): AxiosPromise<ExecutionTask[]> =>
  request({ url: `/heron/runs/${runId}/tasks`, method: 'get' });

export const listRunEvents = (runId: string | number, afterSeq?: number): AxiosPromise<ExecutionEvent[]> =>
  request({ url: `/heron/runs/${runId}/events`, method: 'get', params: { afterSeq } });

export const getRunTaskDetail = (taskId: string | number): AxiosPromise<ExecutionTaskDetail> =>
  request({ url: `/heron/tasks/${taskId}`, method: 'get' });

export const retryRunTask = (taskId: string | number): AxiosPromise<ExecutionTask> =>
  request({ url: `/heron/tasks/${taskId}/retry`, method: 'post' });

export const cancelProductionTask = (runId: string | number): AxiosPromise<ProductionTask> =>
  request({ url: `/heron/production/${runId}/cancel`, method: 'post' });
