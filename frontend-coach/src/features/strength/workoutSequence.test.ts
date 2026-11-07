import { describe, expect, it } from 'vitest';
import type { PlannedSetDto } from '../../shared/api/dtos';
import { restAfter, workoutSequence } from './workoutSequence';

function set(id: string, exerciseId: string, role = 'WORKING', groupId: string | undefined = 'pair') {
  return { id, exerciseId, groupId, groupRestSeconds: 60, prescription: { setRole: role, restSeconds: 30 } } as PlannedSetDto;
}
describe('mobile workout sequence', () => {
  it('runs warm-ups before unequal paired rounds, then backoffs', () => {
    const sequence = workoutSequence([set('a0', 'a', 'WARMUP'), set('a1', 'a'), set('a2', 'a'), set('a3', 'a'),
      set('ab', 'a', 'BACKOFF'), set('b0', 'b', 'WARMUP'), set('b1', 'b'), set('b2', 'b')]);
    expect(sequence.map(s => s.id)).toEqual(['a0', 'b0', 'a1', 'b1', 'a2', 'b2', 'a3', 'ab']);
    expect(sequence.map(s => restAfter(s, s.id === 'ab'))).toEqual([30, 30, 0, 60, 0, 60, 60, 0]);
  });
  it('never starts rest after the final set, including a superset round end', () => {
    const [only] = workoutSequence([set('last', 'a')]);
    expect(restAfter(only, true)).toBe(0);
    expect(restAfter(only, false)).toBe(60);
    const [standalone] = workoutSequence([{ ...set('solo', 'a'), groupId: undefined }]);
    expect(restAfter(standalone, false)).toBe(30);
  });
});
