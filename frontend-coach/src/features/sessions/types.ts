import type { SetStatus } from '../active-session/types';
import type { NextTargetDecisionSourceDto } from '../../shared/api/dtos';

export type NextTargetClassification = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
export type ProgressionDecision = 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';

export type DifficultyValue = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED';

export type SessionSetResult = {
  id: string;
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

export type SessionBlockResult = {
  id: string;
  name: string;
  plannedSets: number;
  loggedSets: number;
  plannedValue: number;
  plannedUnit: 'reps' | 'seconds';
  completedTotal: number;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
};

export type SessionVolumeTotal = {
  unit: 'reps' | 'seconds';
  value: number;
};

export type NextTargetResult = {
  exerciseId?: string;
  exerciseName?: string;
  classification: NextTargetClassification;
  decision: ProgressionDecision;
  decisionSource: NextTargetDecisionSourceDto;
  target: string;
  progressionLever: string;
  explanation: string;
  whyThisTarget: string;
  safetyNote?: string;
  benchmarkCooldownDays?: number;
};

export type BenchmarkResult = {
  benchmarkType: string;
  recoveryNote: string;
};

export type SessionResult = {
  templateName: string;
  completedBlock: string;
  plannedTarget: string;
  completedResult: string;
  totalPlannedValue: number;
  plannedTotals: SessionVolumeTotal[];
  difficulty: DifficultyValue;
  rpe?: number;
  jointStress?: 'NONE' | 'MILD' | 'HIGH';
  energy?: 'LOW' | 'NORMAL' | 'HIGH';
  benchmarkResult?: BenchmarkResult;
  prLabels: string[];
  blocks: SessionBlockResult[];
  sets: SessionSetResult[];
  nextTarget: NextTargetResult;
  exerciseTargets: NextTargetResult[];
};
