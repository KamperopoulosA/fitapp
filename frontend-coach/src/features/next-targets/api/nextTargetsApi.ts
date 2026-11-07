import { apiRequest } from '../../../shared/api/client';
import type { NextTargetDto } from '../../../shared/api/dtos';
import { cacheLatestNextTarget, getCachedLatestNextTarget } from '../../../shared/offline/offlineDb';
import { NetworkError } from '../../../shared/offline/workoutQueue';
import type { NextTarget } from '../types';

export function getLatestNextTarget() {
  return apiRequest<NextTargetDto>('/api/v1/next-targets/latest')
    .then((target) => {
      void cacheLatestNextTarget(target);
      return toNextTarget(target);
    })
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      const cached = await getCachedLatestNextTarget();
      if (!cached) {
        throw error;
      }
      return toNextTarget(cached);
    });
}

export function toNextTarget(target: NextTargetDto): NextTarget {
  return {
    generatedFromSessionId: target.generatedFromSessionId,
    templateName: target.templateName,
    exercise: target.exerciseName,
    classification: target.classification,
    decision: target.decision,
    decisionSource: target.decisionSource ?? 'DETERMINISTIC',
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
