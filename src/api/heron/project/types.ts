import type { ProductionStatus } from '../production/types';

export type VideoProjectStatus =
  | 'draft'
  | 'ready'
  | 'running'
  | 'review_required'
  | 'completed'
  | 'archived';

export type VideoProjectOrigin = 'manual' | 'candidate' | 'research' | 'scheduled';

export type RunKind = 'initial' | 'rerun' | 'repair' | 'variation';

export interface VideoProjectQuery extends PageQuery {
  title?: string;
  status?: VideoProjectStatus | '';
  originType?: VideoProjectOrigin | '';
  params?: Record<string, unknown>;
}

export interface VideoProject {
  id: string;
  ownerId: string;
  title: string;
  topic?: string;
  description?: string;
  originType: VideoProjectOrigin;
  originRefId?: string;
  legacyWorkId?: string;
  status: VideoProjectStatus;
  activeRunId?: string;
  currentVersionId?: string;
  projectConfig?: string;
  revision: number;
  createTime?: string;
  updateTime?: string;
  /** 活动 Run 的执行状态；无活动 Run 时为空。 */
  activeRunStatus?: ProductionStatus;
  activeRunStage?: string;
  activeRunProgress?: number;
}

export interface VideoProjectForm {
  id?: string;
  title: string;
  topic?: string;
  description?: string;
  originType: VideoProjectOrigin;
  originRefId?: string;
  projectConfig?: string;
  revision?: number;
}

export interface ProjectRun {
  runId: string;
  projectId: string;
  workId: string;
  versionId?: string;
  runNo?: number;
  runKind?: RunKind;
  parentRunId?: string;
  status: ProductionStatus;
  stage?: string;
  progress?: number;
  attemptNo?: number;
  startedAt?: string;
  finishedAt?: string;
  errorCode?: string;
  errorReason?: string;
  createTime?: string;
}

export interface ProjectRunForm {
  requestKey?: string;
  runKind: RunKind;
  parentRunId?: string;
}

/** 项目默认输出规格，序列化进 project_config；不改变已运行 Run 的冻结输入。 */
export interface ProjectOutputSpec {
  aspectRatio: '9:16' | '16:9' | '1:1';
  narration: 'none' | 'voiceover';
  subtitles: boolean;
}
