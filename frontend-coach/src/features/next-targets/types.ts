export type NextTarget = {
  generatedFromSessionId?: string;
  templateName: string;
  exercise: string;
  classification: 'EASY' | 'NORMAL' | 'HARD' | 'FAILED' | 'DELOAD';
  decision: 'REPEAT' | 'PROGRESS' | 'DELOAD' | 'CHANGE_VARIATION' | 'REDUCE_LOAD';
  decisionSource: 'DETERMINISTIC' | 'AI_ENHANCED' | 'AI_TIMEOUT' | 'AI_REJECTED' | 'AI_ERROR';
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
