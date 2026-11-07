import { describe, expect, it } from 'vitest';
import { decisionSourceLabel, decisionSourceMessage } from './decisionSourceCopy';

describe('decision source copy', () => {
  it('explains accepted AI decisions and deterministic fallbacks', () => {
    expect(decisionSourceLabel('AI_ENHANCED')).toBe('AI-enhanced');
    expect(decisionSourceMessage('AI_ENHANCED')).toContain('safe bounded candidate');

    expect(decisionSourceLabel('AI_REJECTED')).toBe('Standard recommendation');
    expect(decisionSourceMessage('AI_REJECTED')).toContain('deterministic target was saved');

    expect(decisionSourceLabel('AI_TIMEOUT')).toBe('AI timeout');
    expect(decisionSourceMessage('AI_TIMEOUT')).toContain('took too long');
  });
});
