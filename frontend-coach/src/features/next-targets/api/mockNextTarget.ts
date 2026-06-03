import type { NextTarget } from '../types';

export const mockLatestNextTarget: NextTarget = {
  templateName: 'Pull A',
  exercise: 'Pull-Up',
  classification: 'NORMAL',
  decision: 'PROGRESS',
  decisionSource: 'DETERMINISTIC',
  target: '10 rounds at 5 reps EMOM',
  progressionLever: 'Add 1 rep per round',
  explanation: 'Last session completed every planned set with steady effort. Increase the target while keeping the interval fixed.',
  reason: 'Last session completed every planned set with steady effort.',
  whyThisTarget: 'You completed the previous pull target cleanly, so the next target adds one rep while keeping the interval fixed.',
  confidence: 0.75,
  exerciseTargets: [],
};
