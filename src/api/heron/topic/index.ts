import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ArticleLaunchCommand,
  ArticleLaunchReceipt,
  Reservation,
  Topic,
  TopicDecision,
  TopicPage,
  TopicPageQuery,
  TopicSnapshotRow,
  TopicSnapshotView,
  VibeLaunchCommand,
  VibeLaunchReceipt
} from './types';

/**
 * Topic 统一入口：来源接入、快照、按产品线/账号/角度决策、认领与按 Decision 启动图文 / Vibe。
 * 页面只能从具体 Decision 发起生产，不再手填快照 ID 或正文 URL。
 */
export const pageTopics = (query: TopicPageQuery): AxiosPromise<TopicPage> =>
  request({ url: '/heron/topics', method: 'get', params: query });

export const ingestTopic = (data: Record<string, unknown>): AxiosPromise<Topic> =>
  request({ url: '/heron/topics/ingest', method: 'post', data });

export const listTopicSnapshots = (limit = 20): AxiosPromise<TopicSnapshotRow[]> =>
  request({ url: '/heron/topics/snapshots', method: 'get', params: { limit } });

export const createTopicSnapshot = (data: { topicIds?: Array<string | number>; limit?: number }): AxiosPromise<TopicSnapshotView> =>
  request({ url: '/heron/topics/snapshots', method: 'post', data });

export const getTopicSnapshot = (snapshotId: string | number): AxiosPromise<TopicSnapshotView> =>
  request({ url: `/heron/topics/snapshots/${snapshotId}`, method: 'get' });

export const listSnapshotDecisions = (snapshotId: string | number): AxiosPromise<TopicDecision[]> =>
  request({ url: `/heron/topics/snapshots/${snapshotId}/decisions`, method: 'get' });

export const decideSnapshotItem = (snapshotId: string | number, itemId: string | number,
                                    data: { line: string; accountId: string; angle?: string }): AxiosPromise<TopicDecision> =>
  request({ url: `/heron/topics/snapshots/${snapshotId}/items/${itemId}/decisions`, method: 'post', data });

export const manualDecision = (topicId: string | number,
                               data: { snapshotId: string | number; decision: string; angle?: string; reason?: string }): AxiosPromise<TopicSnapshotView> =>
  request({ url: `/heron/topics/${topicId}/decisions`, method: 'post', data });

export const claimDecision = (decisionId: string | number): AxiosPromise<Reservation> =>
  request({ url: `/heron/topics/decisions/${decisionId}/reservations`, method: 'post' });

export const launchArticleFromDecision = (decisionId: string | number,
                                          data: ArticleLaunchCommand): AxiosPromise<ArticleLaunchReceipt> =>
  request({ url: `/heron/topics/decisions/${decisionId}/article-runs`, method: 'post', data });

export const launchVibeFromDecision = (decisionId: string | number,
                                       data: VibeLaunchCommand): AxiosPromise<VibeLaunchReceipt> =>
  request({ url: `/heron/topics/decisions/${decisionId}/vibe-runs`, method: 'post', data });

export const releaseReservation = (reservationId: string | number): AxiosPromise<Reservation> =>
  request({ url: `/heron/topics/reservations/${reservationId}/release`, method: 'post' });

export const listActiveReservations = (accountId?: string): AxiosPromise<Reservation[]> =>
  request({ url: '/heron/topics/reservations', method: 'get', params: { accountId } });
