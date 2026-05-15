export type NextTarget = {
  templateName: string;
  exercise: string;
  classification: 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
  decision: 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
  target: string;
  progressionLever: string;
  explanation: string;
  reason: string;
  whyThisTarget: string;
  safetyNote?: string;
  benchmarkCooldownDays?: number;
  confidence: number;
  exerciseTargets: Array<{
    exerciseName: string;
    target: string;
    decision: NextTarget['decision'];
    classification: NextTarget['classification'];
    whyThisTarget: string;
  }>;
};
