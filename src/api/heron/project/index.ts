import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ProjectRun,
  ProjectRunForm,
  VideoProject,
  VideoProjectForm,
  VideoProjectQuery
} from './types';

export const listVideoProject = (query: VideoProjectQuery): AxiosPromise<PageResult<VideoProject>> => {
  return request({ url: '/heron/projects/list', method: 'get', params: query });
};

export const getVideoProject = (projectId: string | number): AxiosPromise<VideoProject> => {
  return request({ url: '/heron/projects/' + projectId, method: 'get' });
};

export const addVideoProject = (data: VideoProjectForm): AxiosPromise<VideoProject> => {
  return request({ url: '/heron/projects', method: 'post', data });
};

export const updateVideoProject = (data: VideoProjectForm): AxiosPromise<VideoProject> => {
  return request({ url: '/heron/projects', method: 'put', data });
};

/** 发起 Run；同一项目已有在途 Run 时后端返回 409。 */
export const createProjectRun = (projectId: string | number, data: ProjectRunForm): AxiosPromise<ProjectRun> => {
  return request({ url: `/heron/projects/${projectId}/runs`, method: 'post', data });
};

export const listProjectRuns = (projectId: string | number): AxiosPromise<ProjectRun[]> => {
  return request({ url: `/heron/projects/${projectId}/runs`, method: 'get' });
};
