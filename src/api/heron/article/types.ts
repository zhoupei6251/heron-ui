export interface ArticlePageQuery {
  pageNum: number;
  pageSize: number;
  status?: string;
}

export interface Topic {
  id: string;
  canonicalKey: string;
  title: string;
  category?: string;
  status: string;
  score?: number;
  decision?: string;
  angle?: string;
  readerPromise?: string;
  riskFlags?: string;
  explanationJson?: string;
  latestSignalAt?: string;
  createTime?: string;
  updateTime?: string;
}

export interface TopicSnapshot {
  id: string;
  snapshotHash: string;
  parentSnapshotId?: string;
  status: string;
  reason?: string;
  createdAt?: string;
  items?: Array<Record<string, any>>;
}

export interface ArticleProject {
  id: string;
  line: string;
  topicId?: string;
  accountId: string;
  angleHash?: string;
  title: string;
  status: string;
  latestVersionId?: string;
  legacyWorkId?: string;
  projectConfig?: string;
  revision: number;
  createTime?: string;
  updateTime?: string;
}

export interface ArticleRun {
  id: string;
  projectId: string;
  runNo: number;
  triggerType: string;
  status: string;
  currentStage?: string;
  inputHash: string;
  budgetJson?: string;
  errorCode?: string;
  errorReason?: string;
  createTime?: string;
  updateTime?: string;
}

export interface ArticleTask {
  id: string;
  runId: string;
  stage: string;
  status: string;
  attempt: number;
  leaseOwner?: string;
  leaseUntil?: string;
  outputArtifactId?: string;
  errorCode?: string;
  errorReason?: string;
}

export interface ArticleRunView {
  run: ArticleRun;
  tasks: ArticleTask[];
}

export interface ArticleVersion {
  id: string;
  workId: string;
  versionNo: number;
  contentSnapshot: string;
  contentSha256: string;
  reviewStatus: string;
  projectId?: string;
  planArtifactId?: string;
  documentArtifactId?: string;
  previousVersionId?: string;
  voiceProfileVersion?: string;
  createTime?: string;
}

export interface EvidenceSnapshotView {
  snapshot?: Record<string, any>;
  segments?: Array<Record<string, any>>;
}

export interface ClaimView {
  claim: Record<string, any>;
  evidence: Array<Record<string, any>>;
}

export interface QualityDecision {
  versionId: string;
  contentSha256: string;
  deterministic: string;
  fact: string;
  editorial: string;
  propagation: string;
  human: string;
  finalStatus: string;
  publishAllowed: boolean;
  propagationUncalibrated: boolean;
  allReviewersIndependent: boolean;
  /** LEGACY / SHADOW / ENFORCE；旧后端可空。 */
  publishGateMode?: string;
  /** SHADOW 下“若 ENFORCE 会被挡住”，不影响当前发布。 */
  shadowBlocked?: boolean;
}

export interface ArticleReviewSubmission {
  reviewType: 'FACT' | 'EDITORIAL' | 'PROPAGATION' | 'HUMAN';
  decision: 'PASS' | 'CHANGES_REQUESTED' | 'REJECT' | 'UNCALIBRATED';
  issues: Record<string, any>;
  contentSha256: string;
}

export interface ArticleReview {
  id: string;
  versionId: string;
  reviewType: string;
  reviewerIdentity: string;
  reviewOrigin?: 'MODEL' | 'HUMAN' | 'SYSTEM' | 'LEGACY';
  independent: boolean;
  decision: string;
  issuesJson: string;
  contentSha256: string;
  createTime?: string;
}

export interface ArticleVisual {
  id: string;
  versionId: string;
  slotId: string;
  role: string;
  decision: string;
  specJson: string;
  specArtifactId?: string;
  assetId?: string;
  rightsStatus: string;
  status: string;
}

export interface VoiceProfile {
  id: string;
  accountId: string;
  version: string;
  rulesJson: string;
  status: string;
  createTime?: string;
}

export interface PublishAttempt {
  id: string;
  projectId: string;
  versionId: string;
  requestId: string;
  accountAlias: string;
  status: string;
  externalId?: string;
  receiptArtifactId?: string;
  errorCode?: string;
  payloadHash: string;
  title: string;
  preparedAt?: string;
  submittedAt?: string;
  resolvedAt?: string;
  resolveReason?: string;
  createTime?: string;
}

export interface ArticlePublication {
  id: string;
  projectId: string;
  versionId: string;
  accountId: string;
  externalId: string;
  url?: string;
  publishedAt?: string;
}

export interface MetricRow {
  id: string;
  publicationId: string;
  windowKey: string;
  metricJson: string;
  sourceType: string;
  capturedAt?: string;
}

export interface MetricOverviewRow {
  publication: ArticlePublication;
  metrics: Record<string, Record<string, any>>;
}

export interface StrategyStat {
  id: string;
  strategyVersion: string;
  featureKey: string;
  featureValue: string;
  windowKey: string;
  sampleSize: number;
  metricStats: string;
  confidenceJson?: string;
  updatedAt?: string;
}

export interface EvalCase {
  id: string;
  datasetVersion: string;
  category: string;
  pairKey: string;
  v1VersionId?: string;
  v2VersionId?: string;
  blindLabel: string;
  humanLabel?: string;
  status: string;
  createTime?: string;
}

export interface EvalSummary {
  datasetVersion: string;
  total: number;
  labeled: number;
  pending: number;
  v1Wins: number;
  v2Wins: number;
  ties: number;
  v2WinRate: number;
  confidence: string;
}
