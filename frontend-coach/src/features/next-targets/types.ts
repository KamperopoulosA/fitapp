export type NextTarget = {
  templateName: string;
  exercise: string;
  classification: 'Progress' | 'Repeat' | 'Reduce';
  target: string;
  progressionLever: string;
  explanation: string;
};

