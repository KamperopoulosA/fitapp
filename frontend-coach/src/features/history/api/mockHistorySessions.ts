import type { HistorySession } from '../types';

function createSets(exerciseName: string, plannedValue: number, completedValues: number[]) {
  return completedValues.map((completedValue, index) => ({
    id: `${exerciseName.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
    exerciseName,
    setNumber: index + 1,
    plannedValue,
    plannedUnit: 'reps' as const,
    completedValue,
    status: completedValue >= plannedValue ? ('COMPLETED' as const) : ('FAILED' as const),
  }));
}

export const mockHistorySessions: HistorySession[] = [
  {
    id: 'weighted-dips-2026-04-28',
    date: 'Apr 28, 2026',
    templateName: 'Push B',
    mainExercise: 'Weighted Dips',
    plannedTarget: '20x7',
    completedResult: '16x7 + 4x6',
    classification: 'HARD',
    nextTargetText: '18x7 + 2x6',
    summary: {
      templateName: 'Push B',
      completedBlock: 'Weighted Dips',
      plannedTarget: '20 sets x 7 reps',
      totalPlannedValue: 140,
      plannedTotals: [{ value: 140, unit: 'reps' }],
      difficulty: 'HARD',
      sets: createSets('Weighted Dips', 7, [
        7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6,
      ]),
      nextTarget: {
        classification: 'HARD',
        target: '18x7 + 2x6',
        progressionLever: 'Convert 2 sets into 7s',
        explanation:
          'You completed most of the target but dropped reps near the end, so the next target increases only two sets.',
      },
    },
  },
  {
    id: 'pull-ups-2026-04-26',
    date: 'Apr 26, 2026',
    templateName: 'Pull A',
    mainExercise: 'Pull-ups',
    plannedTarget: '20x5',
    completedResult: '20x5',
    classification: 'NORMAL',
    nextTargetText: '22x5',
    summary: {
      templateName: 'Pull A',
      completedBlock: 'Pull-ups',
      plannedTarget: '20 sets x 5 reps',
      totalPlannedValue: 100,
      plannedTotals: [{ value: 100, unit: 'reps' }],
      difficulty: 'NORMAL',
      sets: createSets('Pull-ups', 5, Array.from({ length: 20 }, () => 5)),
      nextTarget: {
        classification: 'NORMAL',
        target: '22x5',
        progressionLever: 'Add 2 sets',
        explanation: 'You completed every planned set, so the next target adds a small amount of volume.',
      },
    },
  },
  {
    id: 'split-squats-2026-04-24',
    date: 'Apr 24, 2026',
    templateName: 'Legs A',
    mainExercise: 'Split Squats',
    plannedTarget: '30x5',
    completedResult: '30x5',
    classification: 'NORMAL',
    nextTargetText: '32x5',
    summary: {
      templateName: 'Legs A',
      completedBlock: 'Split Squats',
      plannedTarget: '30 sets x 5 reps',
      totalPlannedValue: 150,
      plannedTotals: [{ value: 150, unit: 'reps' }],
      difficulty: 'NORMAL',
      sets: createSets('Split Squats', 5, Array.from({ length: 30 }, () => 5)),
      nextTarget: {
        classification: 'NORMAL',
        target: '32x5',
        progressionLever: 'Add 2 sets',
        explanation: 'You completed the full target cleanly, so the next target adds two more sets.',
      },
    },
  },
];
