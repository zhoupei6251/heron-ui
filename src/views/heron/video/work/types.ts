import type { QualityGate } from './quality-report';

export interface GateRow extends Pick<QualityGate, 'gate' | 'passed' | 'measured'> {
  measuredText: string;
  detail: string;
}
