import { apiRequest } from '../../../shared/api/client';
import type { NextTargetDto } from '../../../shared/api/dtos';
import type { NextTarget } from '../types';

export function getLatestNextTarget() {
  return apiRequest<NextTargetDto>('/api/v1/next-targets/latest').then(toNextTarget);
}

export function toNextTarget(target: NextTargetDto): NextTarget {
  return {
    templateName: target.templateName,
    exercise: target.exerciseName,
    classification: target.classification,
    decision: target.decision,
    target: target.targetText,
    progressionLever: target.progressionLever,
    explanation: target.explanation,
    reason: target.reason ?? target.explanation,
    whyThisTarget: target.whyThisTarget ?? target.reason ?? target.explanation,
    safetyNote: target.safetyNote,
    benchmarkCooldownDays: target.benchmarkCooldownDays,
    confidence: target.confidence,
    exerciseTargets: target.exerciseTargets.map((item) => ({
      exerciseName: item.exerciseName,
      target: item.targetText,
      decision: item.decision,
      classification: item.classification,
      whyThisTarget: item.whyThisTarget ?? item.reason ?? item.explanation,
    })),
  };
}
