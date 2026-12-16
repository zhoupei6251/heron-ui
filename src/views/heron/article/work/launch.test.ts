import { describe, expect, it, vi } from 'vitest';
import { createArticleProductionRun } from '@/api/heron/article';
import { launchArticleFromDecision } from '@/api/heron/topic';
import request from '@/utils/request';

vi.mock('@/utils/request', () => ({ default: vi.fn() }));

describe('图文生产启动', () => {
  it('手工启动保留项目雪花 ID 和来源，提交到生产队列', async () => {
    const input = { sourceType: 'news', url: 'https://example.org/news', selector: 'article', intent: '解释变化' } as const;
    await createArticleProductionRun('1761400000000002202', input);
    expect(request).toHaveBeenCalledWith({ method: 'post', url: '/heron/article/projects/1761400000000002202/production-runs', data: input });
  });

  it('雷达从已冻结决策启动，保留可选的编辑档案', async () => {
    await launchArticleFromDecision('42', { formatProfile: 'knowledge' });
    expect(request).toHaveBeenCalledWith({
      method: 'post', url: '/heron/topics/decisions/42/article-runs', data: { formatProfile: 'knowledge' }
    });
  });
});
