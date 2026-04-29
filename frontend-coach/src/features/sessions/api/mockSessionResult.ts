import type { SessionResult } from '../types';

export const mockSessionResult: SessionResult = {
  templateName: 'Push B',
  completedBlock: 'Weighted Dips',
  plannedTarget: '20 sets x 7 reps',
  totalPlannedValue: 140,
  plannedTotals: [{ value: 140, unit: 'reps' }],
  difficulty: 'HARD',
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
    };
  }),
  nextTarget: {
    classification: 'HARD',
    target: '18x7 + 2x6',
    progressionLever: 'Convert 2 sets into 7s',
    explanation:
      'You completed most of the target but dropped reps near the end, so the next target increases only two sets.',
  },
};
