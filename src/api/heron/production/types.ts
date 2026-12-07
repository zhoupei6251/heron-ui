export type ProductionBizType =
  | 'news_explainer'
  | 'data_board'
  | 'trend_insight'
  | 'knowledge_explainer'
  | 'vibe_video'
  | 'music_video'
  | 'article_v3';

export type ProductionStatus = 'queued' | 'running' | 'cancelling' | 'succeeded' | 'failed' | 'cancelled';

/** 共享 DAG 子任务；id/哈希都是字符串，避免雪花 ID 丢精度。 */
export interface ProductionRunTask {
  id: string;
  runId: string;
  projectId: string;
  nodeKey: string;
  taskType?: string;
  status: string;
  inputHash?: string;
  outputHash?: string;
  attemptCount?: number;
  maxAttempts?: number;
  retryable?: boolean;
  workerId?: string;
  startedAt?: string;
  finishedAt?: string;
  errorCode?: string;
  errorReason?: string;
}

export interface ProductionTaskQuery extends PageQuery {
  bizType?: ProductionBizType | '';
  status?: ProductionStatus | '';
  bizId?: string;
}

export interface ProductionFile {
  artifactId: string;
  kind: string;
  bytes: number;
  sha256: string;
  mediaType: string;
  available: boolean;
}

export interface ProductionStep {
  stage: string;
  status: string;
  startedAt?: string;
  finishedAt?: string;
  errorCode?: string;
  errorReason?: string;
  evidence?: ProductionFile[];
}

export interface ProductionUsage {
  provider?: string;
  model?: string;
  status: string;
  inputTokens?: number | null;
  outputTokens?: number | null;
  elapsedMs?: number | null;
}

export interface ProductionTask {
  id: string;
  bizType: ProductionBizType;
  /** 执行队列，与 bizType 同值 */
  workerQueue?: ProductionBizType;
  /** 共享产线项目类型：VIDEO / ARTICLE */
  projectType?: string;
  bizId: string;
  versionId?: string;
  status: ProductionStatus;
  stage?: string;
  progress?: number;
  attemptNo?: number;
  startedAt?: string;
  finishedAt?: string;
  errorCode?: string;
  errorReason?: string;
  steps?: ProductionStep[];
  /** 新 DAG 任务账；非空时优先于 steps。 */
  runTasks?: ProductionRunTask[];
  usage?: ProductionUsage[];
  artifacts?: ProductionFile[];
  /** 证据来源：冻结快照 kind；music_video 为空 */
  evidenceSource?: string;
}

/** 生成受理回执：任务已入队，产物与状态由任务中心跟踪。 */
export interface ProductionReceipt {
  id: string;
  bizType: ProductionBizType;
  bizId: string;
  versionId: string;
  status: ProductionStatus;
}

export interface ProductionCapability {
  configured: boolean;
  available: boolean;
  reasons: string[];
  capacity: number;
}

export interface ProductionCapabilities {
  news: ProductionCapability;
  musicVideo: ProductionCapability;
}
