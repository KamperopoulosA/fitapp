export type TemplateCategoryDto = 'PUSH' | 'PULL' | 'LEGS';
export type IntervalTypeDto = 'EMOM' | 'DENSITY';
export type TargetUnitDto = 'REPS' | 'SECONDS';
export type SessionStatusDto = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type SetLogStatusDto = 'COMPLETED' | 'FAILED' | 'SKIPPED';
export type NextTargetClassificationDto = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
export type ProgressionDecisionDto = 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
export type JointStressDto = 'NONE' | 'MILD' | 'HIGH';
export type EnergyLevelDto = 'LOW' | 'NORMAL' | 'HIGH';
export type ProgressionModeDto = 'VOLUME_FIRST' | 'REPS_FIRST' | 'LOAD_FIRST' | 'DENSITY_FIRST' | 'MAINTENANCE';

export type TemplateDto = {
  id: string;
  name: string;
  category: TemplateCategoryDto;
  focus: string;
  description: string;
  intervalType: IntervalTypeDto;
  estimatedDurationMinutes: number;
  plannedSets: number;
  plannedTargetText: string;
  customTemplate: boolean;
  progressionMode: ProgressionModeDto;
  timing: {
    workSeconds: number;
    restSeconds: number;
  };
  blocks: TemplateBlockDto[];
  exercises: TemplateExerciseDto[];
};

export type TemplateBlockDto = {
  id: string;
  name: string;
  order: number;
  plannedSets: number;
  target: {
    value: number;
    unit: TargetUnitDto;
  };
  intervalLabel: string;
  exerciseFamily: string;
  variationName: string;
  variationRank: number;
  defaultLoadKg?: number;
  benchmarkEligible: boolean;
};

export type TemplateExerciseDto = {
  id: string;
  name: string;
  order: number;
  sets: number;
  target: {
    value: number;
    unit: TargetUnitDto;
  };
  intervalLabel: string;
  exerciseFamily: string;
  variationName: string;
  variationRank: number;
  defaultLoadKg?: number;
  benchmarkEligible: boolean;
};

export type PlannedSetDto = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  setNumber: number;
  targetValue: number;
  targetUnit: TargetUnitDto;
  exerciseFamily: string;
  variationName: string;
  variationRank: number;
  defaultLoadKg?: number;
  benchmarkEligible: boolean;
};

export type SetLogDto = {
  id: string;
  plannedSetId: string;
  blockId: string;
  exerciseName: string;
  setNumber: number;
  plannedValue: number;
  plannedUnit: TargetUnitDto;
  completedReps: number;
  status: SetLogStatusDto;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback: boolean;
  loggedAt: string;
};

export type SessionDto = {
  id: string;
  templateId: string;
  templateName: string;
  status: SessionStatusDto;
  intervalType: IntervalTypeDto;
  startedAt: string;
  completedAt?: string;
  plannedSets: PlannedSetDto[];
  setLogs: SetLogDto[];
};

export type NextTargetDto = {
  id: string;
  templateId: string;
  templateName: string;
  exerciseId: string;
  exerciseName: string;
  classification: NextTargetClassificationDto;
  decision: ProgressionDecisionDto;
  targetText: string;
  progressionLever: string;
  explanation: string;
  reason: string;
  whyThisTarget: string;
  safetyNote?: string;
  benchmarkCooldownDays?: number;
  confidence: number;
  exerciseTargets: NextTargetItemDto[];
  snapshot?: ProgressionSnapshotDto;
  generatedFromSessionId: string;
  createdAt: string;
};

export type NextTargetItemDto = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  classification: NextTargetClassificationDto;
  decision: ProgressionDecisionDto;
  targetText: string;
  progressionLever: string;
  explanation: string;
  reason: string;
  whyThisTarget: string;
  safetyNote?: string;
  benchmarkCooldownDays?: number;
  confidence: number;
  displayOrder: number;
  snapshot?: ProgressionSnapshotDto;
};

export type ProgressionSnapshotDto = {
  sessionId: string;
  templateId: string;
  exerciseId: string;
  previousTargetText: string;
  completedResultText: string;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
  rpe?: number;
  jointStress?: JointStressDto;
  energy?: EnergyLevelDto;
  totalVolume: number;
  volumeDelta?: number;
  classification: NextTargetClassificationDto;
  decision: ProgressionDecisionDto;
  reason: string;
};

export type VolumeTotalDto = {
  unit: TargetUnitDto;
  value: number;
};

export type SessionSummaryDto = {
  sessionId: string;
  templateName: string;
  completedBlock: string;
  plannedTargetText: string;
  completedResultText: string;
  totals: {
    planned: VolumeTotalDto[];
    completed: VolumeTotalDto[];
    totalPlannedReps: number;
    totalCompletedReps: number;
    completedSets: number;
    failedSets: number;
    skippedSets: number;
  };
  setResults: SetLogDto[];
  blocksSummary: BlockSummaryDto[];
  rpe?: number;
  jointStress?: JointStressDto;
  energy?: EnergyLevelDto;
  difficulty?: string;
  notes?: string;
  benchmarkResult?: BenchmarkResultDto;
  prLabels: string[];
  nextTarget: NextTargetDto;
};

export type BlockSummaryDto = {
  blockId: string;
  blockName: string;
  plannedSets: number;
  loggedSets: number;
  plannedValue: number;
  plannedUnit: TargetUnitDto;
  completedTotal: number;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
};

export type HistorySessionDto = {
  sessionId: string;
  date: string;
  templateName: string;
  mainExerciseId: string;
  mainExercise: string;
  plannedTargetText: string;
  completedResultText: string;
  classification: NextTargetClassificationDto;
  nextTargetText: string;
  prLabels: string[];
  benchmarkRecorded: boolean;
};

export type BenchmarkResultDto = {
  recorded: boolean;
  benchmarkType: string;
  targetText: string;
  resultText: string;
  recoveryNote: string;
};

export type ExerciseHistoryItemDto = {
  sessionId: string;
  date: string;
  templateName: string;
  exerciseId: string;
  exerciseName: string;
  plannedTargetText: string;
  completedResultText: string;
  classification: NextTargetClassificationDto;
  nextTargetText: string;
  prLabels: string[];
  benchmarkRecorded: boolean;
};

export type ExerciseTrendDto = {
  exerciseId: string;
  exerciseName: string;
  currentTotalReps: number;
  previousTotalReps: number;
  currentWeightedReps: number;
  previousWeightedReps: number;
  completedTargetPercent: number;
  failedSets: number;
  skippedSets: number;
  trendText: string;
};

export type SessionTimelineDto = {
  sessionId: string;
  templateName: string;
  blocks: SessionTimelineBlockDto[];
};

export type SessionTimelineBlockDto = {
  exerciseId: string;
  exerciseName: string;
  plannedTargetText: string;
  completedResultText: string;
  classification: NextTargetClassificationDto;
  decision: ProgressionDecisionDto;
  nextTargetText: string;
  progressionLever: string;
  explanation: string;
  whyThisTarget: string;
  snapshot?: ProgressionSnapshotDto;
};

export type PageResponseDto<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
