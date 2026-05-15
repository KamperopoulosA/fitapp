import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkoutTemplate } from '../../features/templates/types';
import {
  appendOfflineSetLog,
  buildOfflineSummary,
  buildOfflineTimeline,
  completeOfflineSession,
  createOfflineSession,
  getOfflineSession,
  listOfflineHistorySessions,
  listOfflineTemplates,
} from './offlineSessions';

const template: WorkoutTemplate = {
  id: 'push-b',
  name: 'Push B',
  category: 'Push',
  focus: 'Dips and shoulder strength',
  intervalType: 'Density',
  durationMinutes: 18,
  plannedSets: 3,
  plannedTargetText: '2x5 reps / 1x20 seconds',
  timing: {
    workSeconds: 45,
    restSeconds: 15,
  },
  exercises: [
    {
      id: 'weighted-dip',
      name: 'Weighted Dip',
      target: { value: 5, unit: 'reps' },
      interval: 'Every 90 seconds',
      sets: 2,
      defaultLoadKg: 20,
      variationName: 'Weighted Dip',
      variationRank: 2,
    },
    {
      id: 'pseudo-planche-lean',
      name: 'Pseudo Planche Lean',
      target: { value: 20, unit: 'seconds' },
      interval: 'Hold',
      sets: 1,
      variationName: 'Pseudo Planche Lean',
      variationRank: 1,
    },
  ],
};

describe('offline sessions', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue('11111111-1111-4111-8111-111111111111');
  });

  it('creates a local active session shell with planned sets and cached template data', () => {
    const session = createOfflineSession(template, 'start-request-1');

    expect(session.id).toBe('local-11111111-1111-4111-8111-111111111111');
    expect(session.status).toBe('ACTIVE');
    expect(session.plannedSets).toHaveLength(3);
    expect(getOfflineSession(session.id)?.templateName).toBe('Push B');
    expect(listOfflineTemplates()).toHaveLength(1);
  });

  it('builds multi-exercise offline summary and timeline without backend progression', () => {
    const session = createOfflineSession(template, 'start-request-1');

    appendOfflineSetLog(session.id, {
      id: 'log-1',
      plannedSetId: session.plannedSets[0].id,
      blockId: 'weighted-dip',
      exerciseName: 'Weighted Dip',
      setNumber: 1,
      plannedValue: 5,
      plannedUnit: 'REPS',
      completedReps: 5,
      status: 'COMPLETED',
      loadKg: 20,
      variationName: 'Weighted Dip',
      usedBodyweightFallback: false,
      loggedAt: new Date().toISOString(),
    });
    appendOfflineSetLog(session.id, {
      id: 'log-2',
      plannedSetId: session.plannedSets[2].id,
      blockId: 'pseudo-planche-lean',
      exerciseName: 'Pseudo Planche Lean',
      setNumber: 1,
      plannedValue: 20,
      plannedUnit: 'SECONDS',
      completedReps: 18,
      status: 'FAILED',
      variationName: 'Pseudo Planche Lean',
      usedBodyweightFallback: false,
      loggedAt: new Date().toISOString(),
    });

    const completed = completeOfflineSession(session.id);
    const summary = buildOfflineSummary(completed ?? session);
    const timeline = buildOfflineTimeline(completed ?? session);

    expect(summary.plannedTargetText).toContain('Weighted Dip: 2 sets x 5 reps');
    expect(summary.plannedTargetText).toContain('Pseudo Planche Lean: 1 sets x 20 seconds');
    expect(summary.completedResultText).toContain('Weighted Dip: 5');
    expect(summary.completedResultText).toContain('Pseudo Planche Lean: 18s');
    expect(summary.nextTarget.exerciseTargets).toHaveLength(2);
    expect(timeline.blocks.map((block) => block.exerciseName)).toEqual(['Weighted Dip', 'Pseudo Planche Lean']);
    expect(listOfflineHistorySessions()).toHaveLength(1);
  });
});
