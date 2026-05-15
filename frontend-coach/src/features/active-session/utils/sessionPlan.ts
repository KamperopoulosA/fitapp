import type { PlannedSet, SetLog, SessionSummary, SetStatus } from '../types';
import type { WorkoutTemplate } from '../../templates/types';

export function buildPlannedSets(template: WorkoutTemplate): PlannedSet[] {
  return template.exercises.flatMap((exercise) =>
    Array.from({ length: exercise.sets }, (_, index) => ({
      id: `${template.id}-${exercise.name.toLowerCase().replaceAll(' ', '-')}-${index + 1}`,
      blockId: exercise.id,
      exerciseName: exercise.name,
      exerciseSetNumber: index + 1,
      target: exercise.target,
      exerciseFamily: exercise.exerciseFamily ?? exercise.name,
      variationName: exercise.variationName ?? exercise.name,
      variationRank: exercise.variationRank ?? 0,
      defaultLoadKg: exercise.defaultLoadKg,
      benchmarkEligible: exercise.benchmarkEligible ?? false,
    })),
  );
}

export function createSetLog(plannedSet: PlannedSet, completedValue: number, status: SetStatus): SetLog {
  return {
    plannedSetId: plannedSet.id,
    blockId: plannedSet.blockId,
    exerciseName: plannedSet.exerciseName,
    setNumber: plannedSet.exerciseSetNumber,
    plannedValue: plannedSet.target.value,
    plannedUnit: plannedSet.target.unit,
    completedValue: status === 'SKIPPED' ? 0 : completedValue,
    status,
    usedBodyweightFallback: false,
  };
}

export function createSessionSummary(template: WorkoutTemplate, plannedSets: PlannedSet[], logs: SetLog[]): SessionSummary {
  return {
    templateId: template.id,
    templateName: template.name,
    intervalType: template.intervalType,
    totalPlannedSets: plannedSets.length,
    totalPlannedValue: plannedSets.reduce((sum, set) => sum + set.target.value, 0),
    plannedSets: plannedSets.map((set) => ({
      id: set.id,
      exerciseName: set.exerciseName,
      setNumber: set.exerciseSetNumber,
      plannedValue: set.target.value,
      plannedUnit: set.target.unit,
    })),
    logs,
    finishedAt: new Date().toISOString(),
  };
}
