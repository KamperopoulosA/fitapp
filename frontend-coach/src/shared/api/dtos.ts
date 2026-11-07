export type WorkoutMode = 'STRENGTH' | 'TIMED';
export type SetPlan = { setKey: string; prescription: SetPrescription; targetRir?: number };
export type SetPrescription = {
  exerciseIdentity: string; equipment: string; grip: string;
  loadType: 'EXTERNAL' | 'BODYWEIGHT' | 'ASSISTANCE';
  setRole: 'WARMUP' | 'WORKING' | 'BACKOFF';
  targetKind: 'FIXED_REPS' | 'REP_RANGE' | 'AMRAP' | 'DURATION';
  repMin: number; repMax: number; loadKg: number; loadIncrementKg: number; restSeconds: number;
  strategy: 'DOUBLE_PROGRESSION' | 'FIXED_REPS_LOAD' | 'REP_PROGRESSION' | 'HOLD_TIME' | 'MAINTENANCE';
};
export type TemplateCategoryDto = 'PUSH' | 'PULL' | 'LEGS';
export type IntervalTypeDto = 'EMOM' | 'DENSITY';
export type TargetUnitDto = 'REPS' | 'SECONDS';
export type SessionStatusDto = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type SetLogStatusDto = 'COMPLETED' | 'FAILED' | 'SKIPPED';
export type NextTargetClassificationDto = 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
export type ProgressionDecisionDto = 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
export type NextTargetDecisionSourceDto = 'DETERMINISTIC' | 'AI_ENHANCED' | 'AI_TIMEOUT' | 'AI_REJECTED' | 'AI_ERROR';
export type JointStressDto = 'NONE' | 'MILD' | 'HIGH';
export type EnergyLevelDto = 'LOW' | 'NORMAL' | 'HIGH';
export type ProgressionModeDto = 'VOLUME_FIRST' | 'REPS_FIRST' | 'LOAD_FIRST' | 'DENSITY_FIRST' | 'MAINTENANCE';
export type ExerciseModalityDto = 'BODYWEIGHT' | 'WEIGHTED' | 'SKILL' | 'INTERVAL';
export type ExerciseDifficultyDto = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type ExperienceLevelDto = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type ProgressionAggressivenessDto = 'CONSERVATIVE' | 'BALANCED' | 'AGGRESSIVE';
export type AiAdviceStatusDto = 'DISABLED' | 'PENDING' | 'GENERATED' | 'FALLBACK' | 'REJECTED' | 'ERROR';

export type TemplateDto = {
  routineRevisionId?: string;
  version?: number;
  workoutMode?: WorkoutMode;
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
  routineFolder: string;
  tags: string[];
  level: ExerciseDifficultyDto;
  equipment: string[];
  progressionMode: ProgressionModeDto;
  timing: {
    workSeconds: number;
    restSeconds: number;
  };
  blocks: TemplateBlockDto[];
  exercises: TemplateExerciseDto[];
};

export type TemplateBlockDto = {
  setPlans?: SetPlan[];
  groupId?: string;
  groupRestSeconds?: number;
  prescription?: SetPrescription;
  warmupSets?: number;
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
  setPlans?: SetPlan[];
  groupId?: string;
  groupRestSeconds?: number;
  prescription?: SetPrescription;
  warmupSets?: number;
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
  setKey?: string;
  targetRir?: number;
  groupId?: string;
  groupRestSeconds?: number;
  prescription?: SetPrescription;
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
  rir?: number;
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
  finishSignals?: { rpe?: number; jointStress?: JointStressDto; energy?: EnergyLevelDto };
  deviceState?: { restUntil?: number; restSetKey?: string; focusSetKey?: string };
  routineRevisionId?: string;
  scheduleOccurrenceId?: string;
  workoutMode?: WorkoutMode;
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
  decisionSource: NextTargetDecisionSourceDto;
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
  setPlans?: SetPlan[];
  targetSets?: number;
  prescription?: SetPrescription;
  ruleVersion?: string;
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
  workoutMode?: WorkoutMode;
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

export type ExerciseDto = {
  custom?: boolean;
  archived?: boolean;
  version?: number;
  id: string;
  name: string;
  movementFamily: string;
  muscles: string[];
  equipment: string;
  modality: ExerciseModalityDto;
  difficulty: ExerciseDifficultyDto;
  skillTrackId?: string;
  skillTrackName?: string;
  skillProgressionOrder: number;
  instructions: string;
  bodyweightCapable: boolean;
  loadCapable: boolean;
  templateHint: string;
};

export type SkillTrackDto = {
  id: string;
  name: string;
  focus: string;
  progressions: ExerciseDto[];
};

export type TrainingProfileDto = {
  goal: string;
  experienceLevel: ExperienceLevelDto;
  trainingDaysPerWeek: number;
  preferredSessionMinutes: number;
  equipment: string[];
  constraintNotes: string;
  progressionAggressiveness: ProgressionAggressivenessDto;
  updatedAt: string;
};

export type UpdateTrainingProfileRequestDto = {
  goal: string;
  experienceLevel: ExperienceLevelDto;
  trainingDaysPerWeek: number;
  preferredSessionMinutes: number;
  equipment: string[];
  constraintNotes: string;
  progressionAggressiveness: ProgressionAggressivenessDto;
};

export type ProgressMetricDto = {
  label: string;
  value: string;
  detail: string;
};

export type ProgressOverviewDto = {
  completedSessions: number;
  completedSets: number;
  failedSets: number;
  skippedSets: number;
  totalCompletedReps: number;
  adherencePercent: number;
  streakDays: number;
  latestClassification: string;
  recoveryFlag: string;
  metrics: ProgressMetricDto[];
};

export type ExerciseProgressDto = {
  exerciseId: string;
  exerciseName: string;
  sessions: number;
  totalCompletedReps: number;
  bestSessionReps: number;
  latestSessionReps: number;
  previousSessionReps: number;
  failedSets: number;
  skippedSets: number;
  latestTargetText: string;
  trendText: string;
};

export type CoachInsightDto = {
  headline: string;
  summary: string;
  nextTargetText: string;
  profileGoal: string;
  coachingCues: string[];
  riskFlags: string[];
  aiStatus: AiAdviceStatusDto;
  sessionId?: string;
  generatedAt: string;
};

export type SyncMutationOperationDto =
  | 'CREATE_EXERCISE'
  | 'UPDATE_EXERCISE'
  | 'START_SESSION'
  | 'LOG_SET'
  | 'APPEND_SET'
  | 'UNDO_SET'
  | 'SUBSTITUTE_EXERCISE'
  | 'UPDATE_SET'
  | 'COMPLETE_SESSION'
  | 'CANCEL_SESSION'
  | 'CREATE_TEMPLATE'
  | 'UPDATE_TEMPLATE'
  | 'UPDATE_SETTINGS'
  | 'UPDATE_TRAINING_PROFILE';

export type SyncMutationStatusDto = 'APPLIED' | 'DUPLICATE' | 'CONFLICT' | 'FAILED';

export type SyncMutationDto = {
  dependsOn?: string[];
  ownerUserId?: string;
  schemaVersion?: number;
  clientMutationId: string;
  operation: SyncMutationOperationDto;
  localEntityId?: string;
  entityId?: string;
  body?: Record<string, unknown>;
  createdAt?: string;
};

export type SyncEntityMappingDto = {
  localId: string;
  serverId: string;
  entityType: string;
};

export type SyncConflictDto = {
  clientMutationId: string;
  operation: SyncMutationOperationDto;
  message: string;
};

export type SyncMutationResultDto = {
  clientMutationId: string;
  operation: SyncMutationOperationDto;
  status: SyncMutationStatusDto;
  serverEntityId?: string;
  response?: unknown;
  error?: string;
};

export type SyncBatchRequestDto = {
  mutations: SyncMutationDto[];
  idMap?: Record<string, string>;
};

export type SyncBatchResultDto = {
  syncCursor: string;
  results: SyncMutationResultDto[];
  mappings: SyncEntityMappingDto[];
  conflicts: SyncConflictDto[];
};

export type SyncBootstrapDto = {
  supportedMutationVersions?: number[];
  syncCursor: string;
  templates: TemplateDto[];
  exerciseCatalog: ExerciseDto[];
  trainingProfile: TrainingProfileDto;
  latestNextTarget?: NextTargetDto;
  activeSession?: SessionDto;
  recentHistory: HistorySessionDto[];
  progressOverview: ProgressOverviewDto;
};

export type PageResponseDto<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
