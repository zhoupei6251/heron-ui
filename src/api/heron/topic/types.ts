import type { PageResult } from '@/api/types';
import type { ArticleSupplementarySource } from '@/api/heron/article/types';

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
  sourceType?: string;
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

/**
 * 从 Decision 启动图文生产的一致性提示。
 * 路径上的 decisionId 才是生产路由权威；下列字段留空即采用冻结证据，填写后仅做一致性校验，
 * 不能覆盖冻结来源。新闻允许补充 CSS 选择器，未指定时使用服务端配置。
 */
export interface ArticleLaunchCommand {
  formatProfile?: string;
  /** 人工指定图文题材策略；留空由后端自动分类并记录置信度。 */
  topic?: string;
  selector?: string;
  supplementarySources?: ArticleSupplementarySource[];
  title?: string;
  accountId?: string;
  provider?: string;
}

export interface ArticleLaunchReceipt {
  projectId: string;
  runId: string | null;
  reservationId: string;
  /** true=复用已有项目/Run（同一决策重复启动，200 幂等）；false=本次新建 */
  reused: boolean;
}

/** 从 Decision 启动 Vibe 的一致性提示；同上，不作为路由依据。 */
export interface VibeLaunchCommand {
  title?: string;
  accountId?: string;
  /** 人工指定视频题材；必须与冻结来源类型自洽，留空按来源类型路由。 */
  genre?: 'NEWS_EXPLAINER' | 'DATA_BOARD' | 'TREND_INSIGHT' | 'KNOWLEDGE_EXPLAINER';
}

export interface VibeLaunchReceipt {
  projectId: string;
  runId: string;
  reservationId: string;
  candidateId?: string;
  /** true=复用已有项目/Run（同一决策重复启动，200 幂等）；false=本次新建 */
  reused: boolean;
}

export type TopicPage = PageResult<Topic>;
