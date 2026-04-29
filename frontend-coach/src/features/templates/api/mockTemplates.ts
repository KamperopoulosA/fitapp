import type { WorkoutTemplate } from '../types';

export const mockTemplates: WorkoutTemplate[] = [
  {
    id: 'push-a',
    name: 'Push A',
    category: 'Push',
    focus: 'Horizontal push volume',
    intervalType: 'EMOM',
    durationMinutes: 20,
    timing: { workSeconds: 45, restSeconds: 15 },
    exercises: [
      { name: 'Ring Push-Up', target: { value: 8, unit: 'reps' }, interval: 'Every minute', sets: 10 },
      { name: 'Pike Push-Up', target: { value: 5, unit: 'reps' }, interval: 'Every minute', sets: 10 },
    ],
  },
  {
    id: 'push-b',
    name: 'Push B',
    category: 'Push',
    focus: 'Dips and shoulder strength',
    intervalType: 'Density',
    durationMinutes: 18,
    timing: { workSeconds: 60, restSeconds: 30 },
    exercises: [
      { name: 'Dip', target: { value: 5, unit: 'reps' }, interval: 'Every 90 seconds', sets: 8 },
      { name: 'Pseudo Planche Lean', target: { value: 20, unit: 'seconds' }, interval: 'Hold', sets: 4 },
    ],
  },
  {
    id: 'pull-a',
    name: 'Pull A',
    category: 'Pull',
    focus: 'Pull-up density',
    intervalType: 'EMOM',
    durationMinutes: 20,
    timing: { workSeconds: 45, restSeconds: 15 },
    exercises: [
      { name: 'Pull-Up', target: { value: 4, unit: 'reps' }, interval: 'Every minute', sets: 10 },
      { name: 'Ring Row', target: { value: 8, unit: 'reps' }, interval: 'Every minute', sets: 10 },
    ],
  },
  {
    id: 'pull-b',
    name: 'Pull B',
    category: 'Pull',
    focus: 'Chin-up strength and scap control',
    intervalType: 'Density',
    durationMinutes: 16,
    timing: { workSeconds: 60, restSeconds: 30 },
    exercises: [
      { name: 'Chin-Up', target: { value: 5, unit: 'reps' }, interval: 'Every 90 seconds', sets: 8 },
      { name: 'Scap Pull', target: { value: 6, unit: 'reps' }, interval: 'Every minute', sets: 6 },
    ],
  },
  {
    id: 'legs-a',
    name: 'Legs A',
    category: 'Legs',
    focus: 'Single-leg strength and hamstrings',
    intervalType: 'EMOM',
    durationMinutes: 24,
    timing: { workSeconds: 45, restSeconds: 15 },
    exercises: [
      { name: 'Split Squat', target: { value: 8, unit: 'reps' }, interval: 'Every minute', sets: 12 },
      { name: 'Nordic Curl Negative', target: { value: 3, unit: 'reps' }, interval: 'Every 2 minutes', sets: 6 },
    ],
  },
];
