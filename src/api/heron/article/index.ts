import type { PageResult } from '@/api/types';
import type { AxiosPromise } from '@/utils/api-types';
import request from '@/utils/request';
import type {
  ArticleFormatProfile,
  ArticlePageQuery,
  ArticlePreviewImage,
  ArticleProject,
  ArticlePublication,
  ArticleReview,
  ArticleReviewSubmission,
  ArticleRun,
  ArticleRunView,
  ArticleTask,
  ArticleTopicStrategy,
  ArticleProductionInput,
  ArticleProductionReceipt,
  ArticleVersion,
  ArticleVisual,
  ClaimView,
  EvalCase,
  EvalSummary,
  EvidenceSnapshotView,
  MetricOverviewRow,
  MetricRow,
  PublishAttempt,
  QualityDecision,
  StrategyStat,
  Topic,
  TopicSnapshot,
  VoiceProfile
} from './types';
import type { ProductionTask } from '@/api/heron/production/types';

export const pageTopics = (query: ArticlePageQuery): AxiosPromise<PageResult<Topic>> =>
  request({ url: '/heron/topics', method: 'get', params: query });

export const ingestTopic = (data: Record<string, any>): AxiosPromise<Topic> =>
  request({ url: '/heron/topics/ingest', method: 'post', data });

export const listTopicSnapshots = (limit = 20): AxiosPromise<TopicSnapshot[]> =>
  request({ url: '/heron/topics/snapshots', method: 'get', params: { limit } });

export const createTopicSnapshot = (data: { topicIds?: Array<string | number>; limit?: number }): AxiosPromise<TopicSnapshot> =>
  request({ url: '/heron/topics/snapshots', method: 'post', data });

export const decideTopic = (topicId: string | number, data: Record<string, any>): AxiosPromise<TopicSnapshot> =>
  request({ url: `/heron/topics/${topicId}/decisions`, method: 'post', data });

export const claimTopic = (topicId: string | number, data: Record<string, any>): AxiosPromise<Record<string, any>> =>
  request({ url: `/heron/topics/${topicId}/reservations`, method: 'post', data });

export const releaseReservation = (reservationId: string | number): AxiosPromise<Record<string, any>> =>
  request({ url: `/heron/topics/reservations/${reservationId}/release`, method: 'post' });

export const listArticleProjects = (query: ArticlePageQuery): AxiosPromise<PageResult<ArticleProject>> =>
  request({ url: '/heron/article/projects', method: 'get', params: query });

export const createArticleProject = (data: Record<string, any>): AxiosPromise<ArticleProject> =>
  request({ url: '/heron/article/projects', method: 'post', data });

export const getArticleProject = (projectId: string | number): AxiosPromise<ArticleProject> =>
  request({ url: `/heron/article/projects/${projectId}`, method: 'get' });

export const listArticleRuns = (projectId: string | number): AxiosPromise<ArticleRun[]> =>
  request({ url: `/heron/article/projects/${projectId}/runs`, method: 'get' });

export const listArticleProductionRuns = (projectId: string | number): AxiosPromise<ProductionTask[]> =>
  request({ url: `/heron/article/projects/${projectId}/production-runs`, method: 'get' });

export const listArticleFormats = (): AxiosPromise<ArticleFormatProfile[]> =>
  request({ url: '/heron/article/format-profiles', method: 'get' });

export const listArticleTopicStrategies = (): AxiosPromise<ArticleTopicStrategy[]> =>
  request({ url: '/heron/article/topic-strategies', method: 'get' });

export const createArticleProductionRun = (projectId: string | number, data: ArticleProductionInput): AxiosPromise<ArticleProductionReceipt> =>
  request({ url: `/heron/article/projects/${projectId}/production-runs`, method: 'post', data });

export const reworkArticleRun = (projectId: string, runId: string, data: { versionId: string; paragraphs: string[] }): AxiosPromise<ArticleProductionReceipt> =>
  request({ url: `/heron/article/projects/${projectId}/production-runs/${runId}/rework`, method: 'post', data });

export const getArticleRun = (runId: string | number): AxiosPromise<ArticleRunView> =>
  request({ url: `/heron/article/runs/${runId}`, method: 'get' });

export const completeArticleStage = (runId: string | number, stage: string, outputArtifactId?: string | number): AxiosPromise<ArticleRunView> =>
  request({ url: `/heron/article/runs/${runId}/stages/${stage}/complete`, method: 'post', data: { outputArtifactId } });

export const cancelArticleRun = (runId: string | number): AxiosPromise<ArticleRun> =>
  request({ url: `/heron/article/runs/${runId}/cancel`, method: 'post' });

export const retryArticleTask = (taskId: string | number): AxiosPromise<ArticleTask> =>
  request({ url: `/heron/article/tasks/${taskId}/retry`, method: 'post' });

export const listArticleVersions = (projectId: string | number): AxiosPromise<ArticleVersion[]> =>
  request({ url: `/heron/article/projects/${projectId}/versions`, method: 'get' });

export const getArticleVersion = (versionId: string | number): AxiosPromise<ArticleVersion> =>
  request({ url: `/heron/article/versions/${versionId}`, method: 'get' });

export const listArticlePreviewImages = (versionId: string | number): AxiosPromise<ArticlePreviewImage[]> =>
  request({ url: `/heron/article/versions/${versionId}/preview-images`, method: 'get' });

export const reviseArticleVersion = (versionId: string | number, data: Record<string, any>): AxiosPromise<ArticleVersion> =>
  request({ url: `/heron/article/versions/${versionId}/revisions`, method: 'post', data });

export const diffArticleVersions = (versionId: string | number, against: string | number): AxiosPromise<Record<string, any>> =>
  request({ url: `/heron/article/versions/${versionId}/diff`, method: 'get', params: { against } });

export const getEvidence = (versionId: string | number): AxiosPromise<EvidenceSnapshotView> =>
  request({ url: `/heron/article/versions/${versionId}/evidence`, method: 'get' });

export const getClaims = (versionId: string | number): AxiosPromise<ClaimView[]> =>
  request({ url: `/heron/article/versions/${versionId}/claims`, method: 'get' });

export const submitArticleReview = (versionId: string | number, data: ArticleReviewSubmission): AxiosPromise<ArticleReview> =>
  request({ url: `/heron/article/versions/${versionId}/reviews`, method: 'post', data });

export const listArticleReviews = (versionId: string | number): AxiosPromise<ArticleReview[]> =>
  request({ url: `/heron/article/versions/${versionId}/reviews`, method: 'get' });

export const getQualityDecision = (versionId: string | number): AxiosPromise<QualityDecision> =>
  request({ url: `/heron/article/versions/${versionId}/quality-decision`, method: 'get' });

export const getVoiceProfiles = (accountId?: string): AxiosPromise<VoiceProfile[]> =>
  request({ url: '/heron/article/voice-profiles', method: 'get', params: { accountId } });

export const saveVoiceProfile = (data: Record<string, any>): AxiosPromise<VoiceProfile> =>
  request({ url: '/heron/article/voice-profiles', method: 'post', data });

export const listArticleVisuals = (versionId: string | number): AxiosPromise<ArticleVisual[]> =>
  request({ url: `/heron/article/versions/${versionId}/visuals`, method: 'get' });

export const replaceArticleVisual = (versionId: string | number, slotId: string, data: Record<string, any>): AxiosPromise<ArticleVisual> =>
  request({ url: `/heron/article/versions/${versionId}/visuals/${slotId}/replace`, method: 'post', data });

export const listPublishAttempts = (projectId: string | number): AxiosPromise<PublishAttempt[]> =>
  request({ url: `/heron/article/projects/${projectId}/publish-attempts`, method: 'get' });

export const preparePublish = (versionId: string | number, accountAlias: string): AxiosPromise<PublishAttempt> =>
  request({ url: `/heron/article/versions/${versionId}/publish/prepare`, method: 'post', data: { accountAlias } });

export const submitPublish = (attemptId: string | number): AxiosPromise<PublishAttempt> =>
  request({ url: `/heron/article/publish-attempts/${attemptId}/submit`, method: 'post' });

export const reconcilePublish = (attemptId: string | number): AxiosPromise<PublishAttempt> =>
  request({ url: `/heron/article/publish-attempts/${attemptId}/reconcile`, method: 'post' });

export const resolvePublish = (attemptId: string | number, data: Record<string, any>): AxiosPromise<PublishAttempt> =>
  request({ url: `/heron/article/publish-attempts/${attemptId}/resolve`, method: 'post', data });

export const listPublicationMetrics = (publicationId: string | number): AxiosPromise<MetricRow[]> =>
  request({ url: `/heron/article/publications/${publicationId}/metrics`, method: 'get' });

export const captureMetric = (publicationId: string | number, data: Record<string, any>): AxiosPromise<MetricRow> =>
  request({ url: `/heron/article/publications/${publicationId}/metrics`, method: 'post', data });

export const metricOverview = (projectId: string | number): AxiosPromise<MetricOverviewRow[]> =>
  request({ url: `/heron/article/projects/${projectId}/metrics/overview`, method: 'get' });

export const refreshStrategyStats = (): AxiosPromise<Array<Record<string, any>>> =>
  request({ url: '/heron/article/strategy-stats/refresh', method: 'post' });

export const listStrategyStats = (): AxiosPromise<StrategyStat[]> =>
  request({ url: '/heron/article/strategy-stats', method: 'get' });

export const createEvalCase = (data: Record<string, any>): AxiosPromise<EvalCase> =>
  request({ url: '/heron/article/eval/cases', method: 'post', data });

export const listEvalCases = (datasetVersion?: string): AxiosPromise<EvalCase[]> =>
  request({ url: '/heron/article/eval/cases', method: 'get', params: { datasetVersion } });

export const labelEvalCase = (caseId: string | number, data: Record<string, any>): AxiosPromise<EvalCase> =>
  request({ url: `/heron/article/eval/cases/${caseId}/label`, method: 'post', data });

export const addEvalResult = (caseId: string | number, data: Record<string, any>): AxiosPromise<Record<string, any>> =>
  request({ url: `/heron/article/eval/cases/${caseId}/results`, method: 'post', data });

export const evalSummary = (datasetVersion: string): AxiosPromise<EvalSummary> =>
  request({ url: '/heron/article/eval/summary', method: 'get', params: { datasetVersion } });
