/** 共享执行视图类型；所有 ID 使用字符串，避免雪花 ID 在浏览器丢精度。 */
export interface ExecutionTask {
  id: string;
  runId: string;
  projectId: string;
  nodeKey: string;
  taskType?: string;
  executorType?: string;
  executorKey?: string;
  roleCode?: string;
  status: string;
  inputSnapshot?: string;
  inputHash?: string;
  outputSnapshot?: string;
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

export interface ExecutionEdge {
  id: string;
  runId: string;
  taskId: string;
  dependsOnTaskId: string;
  dependencyType?: string;
}

export interface ExecutionGraph {
  nodes: ExecutionTask[];
  edges: ExecutionEdge[];
}

export interface ExecutionEvent {
  seq: number;
  eventType: string;
  taskId?: string;
  payload?: string;
  createTime?: string;
}

export interface ExecutionTaskDetail {
  task: ExecutionTask;
  attempts: Array<{
    id: string;
    attemptNo: number;
    status: string;
    leaseToken?: string;
    workerId?: string;
    inputHash?: string;
    outputHash?: string;
    startedAt?: string;
    finishedAt?: string;
    errorCode?: string;
    errorReason?: string;
  }>;
}

export interface ProductionTask {
  id: string;
  bizType: string;
  workerQueue: string;
  projectType?: string;
  evidenceSource?: string;
  bizId: string;
  versionId?: string;
  status: string;
  stage?: string;
  progress?: number;
  attemptNo?: number;
  errorCode?: string;
  errorReason?: string;
  runTasks?: ExecutionTask[];
  steps?: Array<Record<string, unknown>>;
  startedAt?: string;
  finishedAt?: string;
}
