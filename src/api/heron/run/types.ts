export interface RunTask {
  id: string;
  runId: string;
  projectId: string;
  nodeKey: string;
  /** 后端执行计划下发的中文阶段名。 */
  nodeLabel?: string;
  /** 后端执行计划下发的阶段职责。 */
  nodeDescription?: string;
  /** 冻结计划内顺序，从 1 开始。 */
  sequence?: number;
  /** 直接上游节点键。 */
  dependsOn?: string[];
  taskType: string;
  executorType: string;
  executorKey: string;
  roleCode?: string;
  status: string;
  inputSnapshot?: string;
  inputHash?: string;
  outputSnapshot?: string;
  outputHash?: string;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt?: string;
  priority?: number;
  workerId?: string;
  startedAt?: string;
  finishedAt?: string;
  errorCode?: string;
  errorReason?: string;
  createTime?: string;
  updateTime?: string;
  retryable?: boolean;
}

export interface RunTaskAttempt {
  id: string;
  taskId: string;
  attemptNo: number;
  executorType: string;
  executorKey: string;
  provider?: string;
  model?: string;
  promptVersion?: string;
  inputHash?: string;
  outputHash?: string;
  status: string;
  startedAt?: string;
  finishedAt?: string;
  elapsedMs?: number;
  errorCode?: string;
  errorReason?: string;
  traceId?: string;
}

export interface RunTaskDetail {
  task: RunTask;
  attempts: RunTaskAttempt[];
}

export interface RunEdge {
  taskId: string;
  dependsOnTaskId: string;
  dependencyType: string;
}

export interface RunGraph {
  nodes: RunTask[];
  edges: RunEdge[];
}

export interface RunEvent {
  id: string;
  runId: string;
  taskId?: string;
  eventType: string;
  payload?: string;
  seq: number;
  occurredAt?: string;
}

export interface Artifact {
  id: string;
  artifactId: string;
  projectId: string;
  runId: string;
  runTaskId?: string;
  versionId?: string;
  artifactType: string;
  fileName: string;
  mediaType: string;
  bytes: number;
  sha256: string;
  status: string;
  createTime?: string;
}

export interface RunAsset {
  id: string;
  runId: string;
  assetId: string;
  assetVersionId: string;
  usageRole: string;
  shotRef?: string;
  selectionMode: 'AUTO' | 'PREFERRED' | 'PINNED';
  overrideSnapshot?: string;
  createTime?: string;
  assetType?: string;
  assetName?: string;
  versionNo?: number;
}

export interface RunAssetForm {
  assetId: string;
  assetVersionId: string;
  usageRole?: string;
  shotRef?: string;
  selectionMode: 'AUTO' | 'PREFERRED' | 'PINNED';
  overrideSnapshot?: string;
}
