import type { WorkoutTemplate } from '../templates/types';

export type TimerPhase = 'WORK' | 'REST';

export type SetStatus = 'COMPLETED' | 'FAILED' | 'SKIPPED';

export type PlannedSet = {
  id: string;
  blockId: string;
  exerciseName: string;
  exerciseSetNumber: number;
  target: WorkoutTemplate['exercises'][number]['target'];
  exerciseFamily: string;
  variationName: string;
  variationRank: number;
  defaultLoadKg?: number;
  benchmarkEligible: boolean;
};

export type SetLog = {
  id?: string;
  plannedSetId: string;
  blockId: string;
  exerciseName: string;
  setNumber: number;
  plannedValue: number;
  plannedUnit: 'reps' | 'seconds';
  completedValue: number;
  status: SetStatus;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback: boolean;
};

export type SessionPlannedSet = {
  id: string;
  exerciseName: string;
  setNumber: number;
  plannedValue: number;
  plannedUnit: 'reps' | 'seconds';
};

export type SessionSummary = {
  templateId: string;
  templateName: string;
  intervalType: WorkoutTemplate['intervalType'];
  totalPlannedSets: number;
  totalPlannedValue: number;
  plannedSets: SessionPlannedSet[];
  logs: SetLog[];
  finishedAt: string;
};
