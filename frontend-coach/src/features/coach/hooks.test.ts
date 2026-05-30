import { describe, expect, it } from 'vitest';
import { coachInsightRefetchInterval } from './hooks';

describe('coach insight polling', () => {
  it('polls only while async AI advice is pending', () => {
    expect(coachInsightRefetchInterval('PENDING')).toBe(3000);
    expect(coachInsightRefetchInterval('GENERATED')).toBe(false);
    expect(coachInsightRefetchInterval('FALLBACK')).toBe(false);
  });
});
