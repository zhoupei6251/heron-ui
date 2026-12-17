import { describe, expect, it } from 'vitest';
import type { ArticleReview } from '@/api/heron/article/types';
import type { ProductionTask } from '@/api/heron/production/types';
import { blockLabel, isFrozenRun, paragraphLimit, reviewNotes } from './review-notes';

const version = { id: '1234567890123456789', contentSha256: 'hash', productionTaskId: '33' };
const review = (reviewType: string, issues: unknown): ArticleReview => ({
  reviewType, id: '1', versionId: version.id, contentSha256: version.contentSha256,
  reviewerIdentity: 'model', independent: true, decision: 'PASS', issuesJson: JSON.stringify(issues)
});

describe('审稿分流', () => {
  it('依据语义复核逻辑标识定位标题、段落和缺失来源，不按数组顺序猜测位置', () => {
    const notes = reviewNotes([review('FACT', {
      semantic: { expectedClaims: 4, reviewedClaims: 4, claims: [
        { claimId: 'clm_p3_cov_4', status: 'INSUFFICIENT', reason: '未见来源' },
        { claimId: 'clm_p1_q_2', status: 'SUPPORTED' },
        { claimId: 'clm_title_1', status: 'CONTRADICTED', reason: '数字不符' },
        { claimId: 'unknown_id', status: 'INSUFFICIENT', reason: '无法定位' }
      ] }
    })], version);
    expect(notes.facts.map(note => blockLabel(note.block))).toEqual(['第 3 段', '标题', '']);
    expect(notes.facts.map(note => note.text)).toEqual(['未见来源', '数字不符', '无法定位']);
    expect(notes.coverage).toContain('4 / 4');
  });

  it('仅保留当前稿件每类最新审稿，区分复核问题、建议及手工说明', () => {
    const rows = [
      { ...review('EDITORIAL', { semanticEditorialIssues: ['旧稿'] }), contentSha256: 'old' },
      review('EDITORIAL', { quality: '编辑分 83', semanticEditorialIssues: ['存在错误'], semanticEditorialSuggestions: ['调整节奏'] }),
      review('EDITORIAL', { semanticEditorialIssues: ['已修复'] }),
      review('HUMAN', { issues: [{ paragraph: 1, description: '查原文' }] })
    ];
    const notes = reviewNotes(rows, version);
    expect(notes.editorialIssues.map(note => note.text)).toEqual(['存在错误']);
    expect(notes.suggestions.map(note => note.text)).toEqual(['调整节奏']);
    expect(notes.other[0]).toMatchObject({ block: 'p1', text: '查原文' });
    expect(notes.quality).toBe('编辑分 83');
  });

  it('不得把缺失、损坏或覆盖不全的复核记录解释成通过', () => {
    const notes = reviewNotes([review('FACT', { semanticComplete: false }), { ...review('EDITORIAL', {}), issuesJson: '{' }], version);
    expect(notes.other).toHaveLength(2);
    expect(notes.quality).toBe('');
  });

  it('只能修订同项目、同一成功任务的最新冻结版本', () => {
    const run: ProductionTask = { id: '33', bizId: '42', versionId: version.id, status: 'succeeded', bizType: 'article_line' };
    expect(isFrozenRun(run, '42', version, version.id)).toBe(true);
    expect(isFrozenRun(run, '42', version, 'newer')).toBe(false);
    for (const changed of [{ id: '34' }, { bizId: '43' }, { status: 'failed' }, { versionId: '1' }, { bizType: 'vibe_video' }] as const) {
      expect(isFrozenRun({ ...run, ...changed }, '42', version, version.id)).toBe(false);
    }
  });

  it('正文按 Unicode 码点计数，区分首段与其余段落的上限', () => {
    expect(paragraphLimit('  ' + '𠀋'.repeat(30), 0)).toEqual({ count: 30, max: 120, invalid: false });
    expect(paragraphLimit('字'.repeat(29), 0).invalid).toBe(true);
    expect(paragraphLimit('字'.repeat(121), 0).invalid).toBe(true);
    expect(paragraphLimit('字'.repeat(200), 1).invalid).toBe(false);
    expect(paragraphLimit('字'.repeat(201), 1).invalid).toBe(true);
  });
});
