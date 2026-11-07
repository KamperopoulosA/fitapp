export type HistorySession = {
  workoutMode?: 'STRENGTH' | 'TIMED';
  id: string;
  date: string;
  templateName: string;
  mainExerciseId: string;
  mainExercise: string;
  plannedTarget: string;
  completedResult: string;
  classification: 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
  nextTargetText: string;
  prLabels: string[];
  benchmarkRecorded: boolean;
};

export type ExerciseHistoryItem = {
  sessionId: string;
  date: string;
  templateName: string;
  exerciseName: string;
  plannedTarget: string;
  completedResult: string;
  classification: HistorySession['classification'];
  nextTargetText: string;
  prLabels: string[];
  benchmarkRecorded: boolean;
};

export type ExerciseTrend = {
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

export type SessionTimelineBlock = {
  exerciseId: string;
  exerciseName: string;
  plannedTarget: string;
  completedResult: string;
  classification: HistorySession['classification'];
  decision: 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
  nextTargetText: string;
  progressionLever: string;
  explanation: string;
  whyThisTarget: string;
};

export type SessionTimeline = {
  sessionId: string;
  templateName: string;
  blocks: SessionTimelineBlock[];
};
