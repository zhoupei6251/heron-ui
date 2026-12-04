import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type { Asset, AssetForm, AssetQuery, AssetVersionForm } from './types';

export const listAsset = (query: AssetQuery): AxiosPromise<PageResult<Asset>> => {
  return request({ url: '/heron/assets/list', method: 'get', params: query });
};

export const getAsset = (assetId: string | number): AxiosPromise<Asset> => {
  return request({ url: '/heron/assets/' + assetId, method: 'get' });
};

export const addAsset = (data: AssetForm): AxiosPromise<Asset> => {
  return request({ url: '/heron/assets', method: 'post', data });
};

export const updateAsset = (data: AssetForm): AxiosPromise<Asset> => {
  return request({ url: '/heron/assets', method: 'put', data });
};

export const addAssetVersion = (data: AssetVersionForm): AxiosPromise<Asset> => {
  return request({ url: '/heron/assets/versions', method: 'post', data });
};
