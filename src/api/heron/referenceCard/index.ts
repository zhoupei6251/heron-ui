import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ReferenceCardDetail,
  ReferenceCardDraft,
  ReferenceCardOption,
  ReferenceCardQuery,
  ReferenceCardRow
} from './types';

const path = '/heron/referenceCard';

export const listReferenceCards = (params: ReferenceCardQuery): AxiosPromise<PageResult<ReferenceCardRow>> => {
  return request({ url: `${path}/list`, method: 'get', params });
};

export const getReferenceCard = (id: string): AxiosPromise<ReferenceCardDetail> => {
  return request({ url: `${path}/${id}`, method: 'get' });
};

export const listReferenceCardOptions = (): AxiosPromise<ReferenceCardOption[]> => {
  return request({ url: `${path}/options`, method: 'get' });
};

export const saveReferenceCardDraft = (id: string, version: number, data: ReferenceCardDraft): AxiosPromise<void> => {
  return request({ url: `${path}/${id}/draft`, method: 'put', params: { version }, data });
};

export const changeReferenceCardShelf = (
  id: string,
  version: number,
  action: 'shelf' | 'retire'
): AxiosPromise<void> => {
  return request({ url: `${path}/${id}/${action}`, method: 'put', params: { version } });
};
