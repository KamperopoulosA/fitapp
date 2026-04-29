import type { SessionSummary } from '../../active-session/types';
import type { SessionResult } from '../types';
import { mockSessionResult } from '../api/mockSessionResult';

function getDominantExerciseName(summary: SessionSummary) {
  return summary.logs[0]?.exerciseName ?? summary.plannedSets[0]?.exerciseName ?? 'Planned block';
}

function createPlannedTarget(summary: SessionSummary) {
  const targetGroups = summary.plannedSets.reduce<Record<string, { count: number; value: number; unit: string }>>(
    (groups, set) => {
      const key = `${set.exerciseName}-${set.plannedValue}-${set.plannedUnit}`;
      const currentGroup = groups[key] ?? { count: 0, value: set.plannedValue, unit: set.plannedUnit };

      return {
        ...groups,
        [key]: { ...currentGroup, count: currentGroup.count + 1 },
      };
    },
    {},
  );

  const targetText = Object.values(targetGroups)
    .map((group) => `${group.count} sets x ${group.value} ${group.unit}`)
    .join(' / ');

  return targetText || mockSessionResult.plannedTarget;
}

function createPlannedTotals(summary: SessionSummary) {
  const totals = summary.plannedSets.reduce<Record<string, number>>(
    (groups, set) => ({
      ...groups,
      [set.plannedUnit]: (groups[set.plannedUnit] ?? 0) + set.plannedValue,
    }),
    {},
  );

  return Object.entries(totals).map(([unit, value]) => ({
    unit: unit as 'reps' | 'seconds',
    value,
  }));
}

export function toSessionResult(summary?: SessionSummary): SessionResult {
  if (!summary) {
    return mockSessionResult;
  }

  const completedSets = summary.logs.filter((log) => log.status === 'COMPLETED').length;
  const failedSets = summary.logs.filter((log) => log.status === 'FAILED').length;
  const skippedSets = summary.logs.filter((log) => log.status === 'SKIPPED').length;
  const classification = summary.logs.length === 0 ? 'FAILED' : failedSets + skippedSets > 0 ? 'HARD' : 'NORMAL';

  return {
    templateName: summary.templateName,
    completedBlock: getDominantExerciseName(summary),
    plannedTarget: createPlannedTarget(summary),
    totalPlannedValue: summary.totalPlannedValue,
    plannedTotals: createPlannedTotals(summary),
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
        classification === 'FAILED'
          ? 'Repeat the planned session'
          : classification === 'HARD'
          ? `Repeat ${completedSets} completed sets, convert ${failedSets} misses`
          : `Repeat ${summary.totalPlannedSets} sets with the same target`,
      progressionLever:
        classification === 'FAILED'
          ? 'Log the first working set'
          : classification === 'HARD'
          ? 'Convert missed sets'
          : 'Keep interval fixed',
      explanation:
        classification === 'FAILED'
          ? 'No sets were logged, so the next target stays on the selected template instead of progressing.'
          : classification === 'HARD'
          ? 'You missed reps during the session, so the next target focuses on converting misses before progressing.'
          : 'You completed the logged target, so keep the interval fixed and confirm the result next time.',
    },
  };
}
