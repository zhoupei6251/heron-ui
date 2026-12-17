import { describe, expect, it } from 'vitest';
import type { ProductionTask } from '@/api/heron/production/types';
import { canRetryStage, isProductionActive, productionNextStep } from './task-state';

describe('task status', () => {
  it('keeps cancelling active until actual termination', () => {
    expect(isProductionActive('cancelling')).toBe(true);
    expect(isProductionActive('cancelled')).toBe(false);
    expect(isProductionActive('failed')).toBe(false);
  });

  it('treats queued and running as active', () => {
    expect(isProductionActive('queued')).toBe(true);
    expect(isProductionActive('running')).toBe(true);
    expect(isProductionActive('succeeded')).toBe(false);
  });

  it('只对已结束且明确可重试的阶段显示恢复入口', () => {
    expect(canRetryStage('failed', true)).toBe(true);
    expect(canRetryStage('cancelled', true)).toBe(true);
    expect(canRetryStage('failed', false)).toBe(false);
    expect(canRetryStage('running', true)).toBe(false);
    expect(canRetryStage('cancelling', true)).toBe(false);
  });

  it('没有阶段回执时不猜测下一步，外部结果未知时引导人工复核', () => {
    const run: ProductionTask = { id: '1', bizType: 'article_line', bizId: '42', status: 'running' };
    expect(productionNextStep(run)).toContain('等待');
    expect(productionNextStep({ ...run, status: 'failed', errorCode: 'external_outcome_unknown' })).toContain('人工核查');
    expect(productionNextStep({ ...run, status: 'succeeded', versionId: '2' })).toContain('已生成版本');
  });
});
