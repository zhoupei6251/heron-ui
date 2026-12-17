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

export interface ArticleFormatProfile {
  id: string;
  narrative: string;
}

export interface ArticleTopicStrategy {
  id: string;
  label: string;
  editorialGoal: string;
  reader: string;
  angle: string;
  narrative: string;
  evidence: string;
  images: string;
  qualityDimensions: string[];
  applicableFormats: string[];
  forbidden: string[];
  keywords: string[];
  sourceTypes: string[];
}

export interface ArticleSupplementarySource {
  url?: string;
  selector?: string;
  sourceId?: string;
  publisher?: string;
}

/** 手工启动时按证据来源提交定位字段，未指定档案时由后端按题材选择。 */
export interface ArticleProductionInput {
  title?: string;
  intent?: string;
  formatProfile?: string;
  /** 题材策略 ID，留空由后端按选题自动路由。 */
  topic?: string;
  sourceType: 'news' | 'dataset' | 'trend' | 'knowledge_pack';
  url?: string;
  selector?: string;
  sourceId?: string;
  accountId?: string;
  provider?: string;
  supplementarySources?: ArticleSupplementarySource[];
  evidenceKey?: string;
  entryIds?: string[];
  evidenceVersion?: string;
}

export interface ArticleProductionReceipt {
  projectId: string;
  runId: string;
  status: string;
  bizType: 'article_line';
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
  productionTaskId?: string;
  planArtifactId?: string;
  documentArtifactId?: string;
  previousVersionId?: string;
  voiceProfileVersion?: string;
  createTime?: string;
}

export interface ArticleSnapshot {
  title: string;
  cover_asset_id?: string;
  cover_rights_status?: string;
  paragraphs: Array<{ text: string; image?: { asset_id: string; caption: string; rights_status?: string } }>;
}

/** 冻结包内的图片，assetId 为稿件内引用，不能直接用作图片地址。 */
export interface ArticlePreviewImage {
  assetId: string;
  dataUrl: string;
  title?: string;
  provider?: string;
  creator?: string;
  creatorUrl?: string;
  sourcePageUrl?: string;
  license?: string;
  licenseUrl?: string;
  attributionText?: string;
  rightsStatus?: string;
  aiGenerated?: boolean;
}

interface ArticleEvidenceSegment {
  id: string;
  segmentNo: number;
  segmentText: string;
  startOffset: number;
  endOffset: number;
}

export interface EvidenceSnapshotView {
  snapshot?: { sourceUrl?: string };
  segments?: ArticleEvidenceSegment[];
}

export interface ClaimView {
  claim: { id: string; blockId: string; claimType: string; normalizedText: string; status: string };
  evidence: Array<{ link: { segmentId: string; quote?: string }; segment?: ArticleEvidenceSegment }>;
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
  baselineVersionId?: string;
  candidateVersionId?: string;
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
  baselineWins: number;
  candidateWins: number;
  ties: number;
  candidateWinRate: number;
  confidence: string;
}
