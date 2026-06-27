import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionDto } from '../../../shared/api/dtos';
import { savePendingCompletedSession } from '../../../shared/offline/offlineSessions';
import { queueOfflineEvent } from '../../../shared/offline/workoutQueue';
import { getSessionSummary } from './sessionsApi';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

describe('session summary api', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  it('returns a pending local summary while completion is queued for sync', async () => {
    const session = makeCompletedSession('server-session-1');
    savePendingCompletedSession(session, session.setLogs);
    queueOfflineEvent({
      id: 'complete-1',
      method: 'POST',
      path: '/api/v1/sessions/server-session-1/complete',
      body: { rpe: 7, jointStress: 'NONE', energy: 'NORMAL', clientRequestId: 'complete-1' },
    });

    const summary = await getSessionSummary('server-session-1');

    expect(summary.sessionId).toBe('server-session-1');
    expect(summary.nextTarget.progressionLever).toBe('Pending official sync');
    expect(summary.nextTarget.decisionSource).toBe('DETERMINISTIC');
    expect(fetch).not.toHaveBeenCalled();
  });
});

function makeCompletedSession(id: string): SessionDto {
  return {
    id,
    templateId: 'pull-a',
    templateName: 'Pull A',
    status: 'COMPLETED',
    intervalType: 'DENSITY',
    startedAt: '2026-06-27T09:00:00.000Z',
    completedAt: '2026-06-27T09:20:00.000Z',
    plannedSets: [
      {
        id: 'planned-1',
        exerciseId: 'ring-row',
        exerciseName: 'Ring Row',
        setNumber: 1,
        targetValue: 8,
        targetUnit: 'REPS',
        exerciseFamily: 'Row',
        variationName: 'Ring Row',
        variationRank: 1,
        benchmarkEligible: false,
      },
    ],
    setLogs: [
      {
        id: 'log-1',
        plannedSetId: 'planned-1',
        blockId: 'ring-row',
        exerciseName: 'Ring Row',
        setNumber: 1,
        plannedValue: 8,
        plannedUnit: 'REPS',
        completedReps: 8,
        status: 'COMPLETED',
        variationName: 'Ring Row',
        usedBodyweightFallback: false,
        loggedAt: '2026-06-27T09:10:00.000Z',
      },
    ],
  };
}
