import type { SessionSummary } from '../../active-session/types';
import type { SessionResult } from '../types';
import { mockSessionResult } from '../api/mockSessionResult';

function getDominantExerciseName(summary: SessionSummary) {
  return summary.logs[0]?.exerciseName ?? 'Completed block';
}

function createPlannedTarget(summary: SessionSummary) {
  const firstLog = summary.logs[0];

  if (!firstLog) {
    return mockSessionResult.plannedTarget;
  }

  return `${summary.totalPlannedSets} sets x ${firstLog.plannedValue} ${firstLog.plannedUnit}`;
}

export function toSessionResult(summary?: SessionSummary): SessionResult {
  if (!summary || summary.logs.length === 0) {
    return mockSessionResult;
  }

  const completedSets = summary.logs.filter((log) => log.status === 'COMPLETED').length;
  const failedSets = summary.logs.filter((log) => log.status === 'FAILED').length;
  const classification = failedSets > 0 ? 'HARD' : 'NORMAL';

  return {
    templateName: summary.templateName,
    completedBlock: getDominantExerciseName(summary),
    plannedTarget: createPlannedTarget(summary),
    totalPlannedValue: summary.totalPlannedValue,
    difficulty: classification,
    sets: summary.logs.map((log) => ({
      id: log.plannedSetId,
      exerciseName: log.exerciseName,
      setNumber: log.setNumber,
      plannedValue: log.plannedValue,
      plannedUnit: log.plannedUnit,
      completedValue: log.completedValue,
      status: log.status,
    })),
    nextTarget: {
      classification,
      target:
        classification === 'HARD'
          ? `Repeat ${completedSets} completed sets, convert ${failedSets} misses`
          : `Repeat ${summary.totalPlannedSets} sets with the same target`,
      progressionLever: classification === 'HARD' ? 'Convert missed sets' : 'Keep interval fixed',
      explanation:
        classification === 'HARD'
          ? 'You missed reps during the session, so the next target focuses on converting misses before progressing.'
          : 'You completed the logged target, so keep the interval fixed and confirm the result next time.',
    },
  };
}
