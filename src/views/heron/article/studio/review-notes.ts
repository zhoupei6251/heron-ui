import type { ArticleReview, ArticleSnapshot, ArticleVersion } from '@/api/heron/article/types';
import type { ProductionTask } from '@/api/heron/production/types';

export function parseArticle(snapshot: string) {
  try {
    const value: ArticleSnapshot = JSON.parse(snapshot);
    if (typeof value?.title !== 'string' || !Array.isArray(value.paragraphs) || !value.paragraphs.length) return null;
    return value.paragraphs.every(p => typeof p?.text === 'string') ? value : null;
  } catch {
    return null;
  }
}

export function isFrozenRun(run: ProductionTask, projectId: string, version: Pick<ArticleVersion, 'id' | 'productionTaskId'>, latestVersionId?: string) {
  return !!latestVersionId && String(latestVersionId) === String(version.id)
    && run.bizType === 'article_line' && run.status === 'succeeded' && String(run.id) === String(version.productionTaskId)
    && String(run.bizId) === String(projectId) && String(run.versionId) === String(version.id);
}

export function paragraphLimit(text: string, index: number) {
  const count = Array.from(text.trim()).length;
  const max = index === 0 ? 120 : 200;
  return { count, max, invalid: count < 30 || count > max };
}

export interface ReviewNote {
  label: string;
  text: string;
  block?: string;
}

export function blockLabel(block?: string) {
  if (block === 'title') return '标题';
  if (block && /^p[1-9]\d*$/.test(block)) return `第 ${block.slice(1)} 段`;
  return '';
}

// 语义复核存的是 ClaimExtractor 的逻辑 ID，不能当作证据表的雪花主键。
function claimBlock(id: unknown) {
  return typeof id === 'string' ? /^clm_(title|p[1-9]\d*)_(?:q_|cov_)?\d+$/.exec(id)?.[1] : undefined;
}

export function reviewNotes(reviews: ArticleReview[], version: Pick<ArticleVersion, 'id' | 'contentSha256'>) {
  const facts: ReviewNote[] = [];
  const editorialIssues: ReviewNote[] = [];
  const suggestions: ReviewNote[] = [];
  const other: ReviewNote[] = [];
  const seen = new Set<string>();
  let quality = '';
  let coverage = '';
  // 与服务端决策一致，按接口倒序取各类最新记录。全部历史仍可从审稿表查看。
  for (const row of reviews) {
    if (String(row.versionId) !== String(version.id) || row.contentSha256 !== version.contentSha256 || seen.has(row.reviewType)) continue;
    seen.add(row.reviewType);
    let data;
    try {
      data = JSON.parse(row.issuesJson);
    } catch {
      other.push({ label: row.reviewType, text: '记录无法解析，请查看审稿原文' });
      continue;
    }
    if (row.reviewType === 'FACT') {
      const semantic = data?.semantic;
      if (Number.isInteger(semantic?.reviewedClaims) && Number.isInteger(semantic?.expectedClaims)) {
        coverage = `已复核 ${semantic.reviewedClaims} / ${semantic.expectedClaims} 条事实`;
      }
      if (data?.semanticComplete === false || semantic?.complete === false) {
        other.push({ label: '事实复核未完成', text: String(semantic?.reason || data?.semanticStatus || '请查看审稿原文') });
      }
      for (const claim of Array.isArray(semantic?.claims) ? semantic.claims : []) {
        if (claim?.status !== 'CONTRADICTED' && claim?.status !== 'INSUFFICIENT') continue;
        facts.push({
          label: claim.status === 'CONTRADICTED' ? '事实冲突' : '证据不足',
          text: String(claim.reason || claim.claimId || '请核对稿件与来源'),
          block: claimBlock(claim.claimId)
        });
      }
    }
    if (row.reviewType === 'EDITORIAL') {
      if (typeof data?.quality === 'string') quality = data.quality;
      const problems = data?.semanticEditorialIssues;
      for (const issue of Array.isArray(problems) ? problems : []) {
        if (typeof issue === 'string' && issue.trim()) editorialIssues.push({ label: '编辑复核', text: issue });
      }
      const items = data?.semanticEditorialSuggestions;
      for (const issue of Array.isArray(items) ? items : []) {
        if (typeof issue === 'string' && issue.trim()) suggestions.push({ label: '编辑建议', text: issue });
      }
    }
    for (const issue of Array.isArray(data?.issues) ? data.issues : []) {
      const text = typeof issue === 'string' ? issue : issue?.description || issue?.reason || issue?.message;
      if (typeof text !== 'string' || !text.trim()) continue;
      const block = blockLabel(issue.blockId) ? issue.blockId : Number.isInteger(issue.paragraph) && issue.paragraph > 0
        ? `p${issue.paragraph}` : claimBlock(issue.claimId);
      const target = row.reviewType === 'FACT' ? facts : row.reviewType === 'EDITORIAL' ? suggestions : other;
      target.push({ label: row.reviewType === 'FACT' ? '事实复核' : row.reviewType === 'EDITORIAL' ? '编辑意见' : row.reviewType, text, block });
    }
  }
  return { facts, editorialIssues, suggestions, other, coverage, quality };
}
