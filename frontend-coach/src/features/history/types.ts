import type { SessionResult } from '../sessions/types';

export type HistorySession = {
  id: string;
  date: string;
  templateName: string;
  mainExercise: string;
  plannedTarget: string;
  completedResult: string;
  classification: SessionResult['nextTarget']['classification'];
  nextTargetText: string;
  summary: SessionResult;
};

