import { describe, expect, it } from 'vitest';
import { bucketText } from './buckets';

describe('归因桶值的中文映射', () => {
  it('line 维度三种证据来源偏好翻成中文', () => {
    expect(bucketText('line', 'DATA_BOARD')).toBe('数据证据');
    expect(bucketText('line', 'TREND_INSIGHT')).toBe('趋势证据');
    expect(bucketText('line', 'NEWS_EXPLAINER')).toBe('新闻证据');
  });

  it('kind 维度证据快照形状翻成中文', () => {
    expect(bucketText('kind', 'article')).toBe('新闻证据');
    expect(bucketText('kind', 'data_board')).toBe('数据证据');
    expect(bucketText('kind', 'trend')).toBe('趋势证据');
    expect(bucketText('kind', 'knowledge_explainer')).toBe('知识证据');
  });

  it('source 维度四种来源翻成中文', () => {
    expect(bucketText('source', 'data_board')).toBe('数据证据');
    expect(bucketText('source', 'trend')).toBe('趋势证据');
    expect(bucketText('source', 'research')).toBe('调研');
    expect(bucketText('source', 'hotlist')).toBe('热榜');
  });

  it('未命中的桶值保持原值，未记录也原样返回', () => {
    expect(bucketText('line', 'SOMETHING_NEW')).toBe('SOMETHING_NEW');
    expect(bucketText('kind', 'old_kind')).toBe('old_kind');
    expect(bucketText('source', 'unknown_source')).toBe('unknown_source');
    expect(bucketText('line', '未记录')).toBe('未记录');
  });
});
