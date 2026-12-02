/**
 * 归因桶值的中文映射：后端按原始取值分组（line/kind/source 都是线上枚举），
 * 界面只做翻译，不改变分组、不合并桶、不给未命中的值编名字。
 *
 * line = 证据来源偏好（编辑选题）；kind = 证据快照形状。
 */

import type { InsightDimension } from '@/api/heron/metrics';

/** 维度 → 原始桶值 → 中文名。没登记的组合返回原值。 */
const BUCKET_TEXT: Partial<Record<InsightDimension, Record<string, string>>> = {
  line: {
    DATA_BOARD: '数据证据',
    TREND_INSIGHT: '趋势证据',
    NEWS_EXPLAINER: '新闻证据'
  },
  kind: {
    article: '新闻证据',
    data_board: '数据证据',
    trend: '趋势证据',
    knowledge_explainer: '知识证据'
  },
  source: {
    data_board: '数据证据',
    trend: '趋势证据',
    research: '调研',
    hotlist: '热榜'
  }
};

/**
 * 把某个维度的桶值翻成中文。未命中时原样返回，保证「新枚举上线但页面没跟上」时
 * 仍然看得到后端真实分组，而不是一堆空白。`未记录` 不在映射表里，也原样返回。
 */
export function bucketText(dimension: InsightDimension, bucket: string): string {
  return BUCKET_TEXT[dimension]?.[bucket] ?? bucket;
}
