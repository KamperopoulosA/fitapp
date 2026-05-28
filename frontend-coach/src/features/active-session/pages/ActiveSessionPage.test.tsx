import { beforeEach, describe, expect, it } from 'vitest';
import { queueOfflineSessionCompletion } from './ActiveSessionPage';
import { listOfflineEvents } from '../../../shared/offline/workoutQueue';

describe('queueOfflineSessionCompletion', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('stores a completion event so the app can show a queued finish state', () => {
    queueOfflineSessionCompletion('session-1', {
      rpe: 7,
      jointStress: 'NONE',
      energy: 'NORMAL',
      clientRequestId: 'complete-1',
    });

    expect(listOfflineEvents()).toEqual([
      expect.objectContaining({
        id: 'complete-1',
        method: 'POST',
        path: '/api/v1/sessions/session-1/complete',
      }),
    ]);
  });
});
