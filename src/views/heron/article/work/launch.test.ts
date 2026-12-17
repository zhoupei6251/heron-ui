import { describe, expect, it, vi } from 'vitest';
import { createArticleProductionRun, listArticlePreviewImages, reworkArticleRun } from '@/api/heron/article';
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

  it('预览只读指定版本图片，同篇修订只传版本号和有序正文', async () => {
    const versionId = '1761400000000002203';
    await listArticlePreviewImages(versionId);
    expect(request).toHaveBeenCalledWith({ method: 'get', url: `/heron/article/versions/${versionId}/preview-images` });
    await reworkArticleRun('42', '151', { versionId, paragraphs: ['首段', '修订段落'] });
    expect(request).toHaveBeenCalledWith({
      method: 'post', url: '/heron/article/projects/42/production-runs/151/rework', data: { versionId, paragraphs: ['首段', '修订段落'] }
    });
  });
});
