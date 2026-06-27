import type { SessionResult } from '../types';

export const mockSessionResult: SessionResult = {
  templateName: 'Push B',
  completedBlock: 'Weighted Dips',
  plannedTarget: '20 sets x 7 reps',
  completedResult: '16x7 + 4x6',
  totalPlannedValue: 140,
  plannedTotals: [{ value: 140, unit: 'reps' }],
  difficulty: 'HARD',
  prLabels: [],
  blocks: [
    {
      id: 'weighted-dips',
      name: 'Weighted Dips',
      plannedSets: 20,
      loggedSets: 20,
      plannedValue: 7,
      plannedUnit: 'reps',
      completedTotal: 136,
      completedSets: 16,
      failedSets: 4,
      skippedSets: 0,
    },
  ],
  sets: Array.from({ length: 20 }, (_, index) => {
    const completedValue = index < 16 ? 7 : 6;

    return {
      id: `weighted-dips-${index + 1}`,
      exerciseName: 'Weighted Dips',
      setNumber: index + 1,
      plannedValue: 7,
      plannedUnit: 'reps',
      completedValue,
      status: completedValue === 7 ? 'COMPLETED' : 'FAILED',
      usedBodyweightFallback: false,
    };
  }),
  nextTarget: {
    classification: 'HARD',
    decision: 'PROGRESS',
    decisionSource: 'DETERMINISTIC',
    target: '18x7 + 2x6',
    progressionLever: 'Convert 2 sets into 7s',
    explanation:
      'You completed most of the target but dropped reps near the end, so the next target increases only two sets.',
    whyThisTarget:
      'You completed 16 of 20 target sets at full reps and dropped reps late, so the next target converts only two sets before pushing harder.',
  },
  exerciseTargets: [],
};
