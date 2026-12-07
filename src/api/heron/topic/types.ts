import type { PageResult } from '@/api/types';

/** Topic 分页查询；雪花 ID 一律字符串，避免 JS 精度丢失。 */
export interface TopicPageQuery {
  pageNum: number;
  pageSize: number;
}

export interface Topic {
  id: string;
  canonicalKey: string;
  title: string;
  category?: string;
  status: string;
  firstSeenAt?: string;
  lastSeenAt?: string;
}

export interface TopicSnapshotRow {
  id: string;
  snapshotHash: string;
  strategyVersion: string;
  itemCount: number;
  createdAt?: string;
}

export interface TopicSnapshotItem {
  item: {
    id: string;
    snapshotId: string;
    topicId: string;
    score: number;
    decision: string;
    angle?: string;
    readerPromise?: string;
    riskFlags?: string;
    rejectCode?: string;
    scoreExplanation?: string;
  };
  topicTitle: string;
  category?: string;
}

export interface TopicSnapshotView {
  snapshot: TopicSnapshotRow;
  items: TopicSnapshotItem[];
}

export interface TopicDecision {
  id: string;
  snapshotId: string;
  snapshotItemId: string;
  topicId: string;
  line: string;
  accountId: string;
  angle?: string;
  angleHash: string;
  score: number;
  decision: string;
  readerPromise?: string;
  riskFlags?: string;
  reasonJson?: string;
}

export interface Reservation {
  id: string;
  topicId: string;
  snapshotId?: string;
  snapshotItemId?: string;
  decisionId?: string;
  line: string;
  accountId: string;
  status: string;
  expiresAt?: string;
  projectId?: string;
}

export interface ArticleLaunchCommand {
  title?: string;
  url: string;
  selector: string;
  sourceId?: number;
  accountId: string;
  provider?: string;
}

export interface ArticleLaunchReceipt {
  projectId: string;
  runId: string;
  reservationId: string;
}

export type TopicPage = PageResult<Topic>;
