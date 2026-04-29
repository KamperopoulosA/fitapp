import type { SetStatus } from '../active-session/types';

export type NextTargetClassification = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED';

export type DifficultyValue = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED';

export type SessionSetResult = {
  id: string;
  exerciseName: string;
  setNumber: number;
  plannedValue: number;
  plannedUnit: 'reps' | 'seconds';
  completedValue: number;
  status: SetStatus;
};

export type SessionVolumeTotal = {
  unit: 'reps' | 'seconds';
  value: number;
};

export type NextTargetResult = {
  classification: NextTargetClassification;
  target: string;
  progressionLever: string;
  explanation: string;
};

export type SessionResult = {
  templateName: string;
  completedBlock: string;
  plannedTarget: string;
  totalPlannedValue: number;
  plannedTotals: SessionVolumeTotal[];
  difficulty: DifficultyValue;
  sets: SessionSetResult[];
  nextTarget: NextTargetResult;
};
