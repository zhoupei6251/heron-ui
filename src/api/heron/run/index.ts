import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  Artifact,
  RunAsset,
  RunAssetForm,
  RunEvent,
  RunGraph,
  RunTask,
  RunTaskDetail
} from './types';

export const getRunGraph = (runId: string | number): AxiosPromise<RunGraph> => {
  return request({ url: `/heron/runs/${runId}/graph`, method: 'get' });
};

export const listRunTasks = (runId: string | number): AxiosPromise<RunTask[]> => {
  return request({ url: `/heron/runs/${runId}/tasks`, method: 'get' });
};

export const getRunTask = (taskId: string | number): AxiosPromise<RunTaskDetail> => {
  return request({ url: `/heron/tasks/${taskId}`, method: 'get' });
};

export const retryRunTask = (taskId: string | number): AxiosPromise<RunTask> => {
  return request({ url: `/heron/tasks/${taskId}/retry`, method: 'post' });
};

export const listRunEvents = (runId: string | number, afterSeq?: number): AxiosPromise<RunEvent[]> => {
  return request({ url: `/heron/runs/${runId}/events`, method: 'get', params: { afterSeq } });
};

export const listRunArtifacts = (runId: string | number): AxiosPromise<Artifact[]> => {
  return request({ url: `/heron/runs/${runId}/artifacts`, method: 'get' });
};

export const listProjectArtifacts = (projectId: string | number): AxiosPromise<Artifact[]> => {
  return request({ url: `/heron/projects/${projectId}/artifacts`, method: 'get' });
};

export const listRunAssets = (runId: string | number): AxiosPromise<RunAsset[]> => {
  return request({ url: `/heron/runs/${runId}/assets`, method: 'get' });
};

export const bindRunAsset = (runId: string | number, data: RunAssetForm): AxiosPromise<RunAsset> => {
  return request({ url: `/heron/runs/${runId}/assets`, method: 'post', data });
};
