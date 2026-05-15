import type { PlannedSet, SetLog } from './types';
import type { PlannedSetDto, SetLogDto } from '../../shared/api/dtos';

export function toPlannedSet(set: PlannedSetDto): PlannedSet {
  return {
    id: set.id,
    blockId: set.exerciseId,
    exerciseName: set.exerciseName,
    exerciseSetNumber: set.setNumber,
    target: {
      value: set.targetValue,
      unit: set.targetUnit === 'SECONDS' ? 'seconds' : 'reps',
    },
    exerciseFamily: set.exerciseFamily,
    variationName: set.variationName,
    variationRank: set.variationRank,
    defaultLoadKg: set.defaultLoadKg,
    benchmarkEligible: set.benchmarkEligible,
  };
}

export function toSetLog(log: SetLogDto): SetLog {
  return {
    id: log.id,
    plannedSetId: log.plannedSetId,
    blockId: log.blockId,
    exerciseName: log.exerciseName,
    setNumber: log.setNumber,
    plannedValue: log.plannedValue,
    plannedUnit: log.plannedUnit === 'SECONDS' ? 'seconds' : 'reps',
    completedValue: log.completedReps,
    status: log.status,
    loadKg: log.loadKg,
    variationName: log.variationName,
    usedBodyweightFallback: log.usedBodyweightFallback,
  };
}
