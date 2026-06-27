import type { SessionSummaryDto } from '../../shared/api/dtos';
import type { SessionResult } from './types';

export function toSessionResult(summary: SessionSummaryDto): SessionResult {
  return {
    templateName: summary.templateName,
    completedBlock: summary.completedBlock,
    plannedTarget: summary.plannedTargetText,
    completedResult: summary.completedResultText,
    totalPlannedValue: summary.totals.totalPlannedReps,
    plannedTotals: summary.totals.planned.map((total) => ({
      value: total.value,
      unit: total.unit === 'SECONDS' ? 'seconds' : 'reps',
    })),
    difficulty: toDifficulty(summary.nextTarget.classification),
    rpe: summary.rpe,
    jointStress: summary.jointStress,
    energy: summary.energy,
    benchmarkResult: summary.benchmarkResult
      ? {
          benchmarkType: summary.benchmarkResult.benchmarkType,
          recoveryNote: summary.benchmarkResult.recoveryNote,
        }
      : undefined,
    prLabels: summary.prLabels,
    blocks: summary.blocksSummary.map((block) => ({
      id: block.blockId,
      name: block.blockName,
      plannedSets: block.plannedSets,
      loggedSets: block.loggedSets,
      plannedValue: block.plannedValue,
      plannedUnit: block.plannedUnit === 'SECONDS' ? 'seconds' : 'reps',
      completedTotal: block.completedTotal,
      completedSets: block.completedSets,
      failedSets: block.failedSets,
      skippedSets: block.skippedSets,
    })),
    sets: summary.setResults.map((set) => ({
      id: set.id,
      exerciseName: set.exerciseName,
      setNumber: set.setNumber,
      plannedValue: set.plannedValue,
      plannedUnit: set.plannedUnit === 'SECONDS' ? 'seconds' : 'reps',
      completedValue: set.completedReps,
      status: set.status,
      loadKg: set.loadKg,
      variationName: set.variationName,
      usedBodyweightFallback: set.usedBodyweightFallback,
    })),
    nextTarget: {
      classification: summary.nextTarget.classification,
      decision: summary.nextTarget.decision,
      decisionSource: summary.nextTarget.decisionSource ?? 'DETERMINISTIC',
      target: summary.nextTarget.targetText,
      progressionLever: summary.nextTarget.progressionLever,
      explanation: summary.nextTarget.explanation,
      whyThisTarget: summary.nextTarget.whyThisTarget ?? summary.nextTarget.reason ?? summary.nextTarget.explanation,
      safetyNote: summary.nextTarget.safetyNote,
      benchmarkCooldownDays: summary.nextTarget.benchmarkCooldownDays,
    },
    exerciseTargets: (summary.nextTarget.exerciseTargets ?? []).map((target) => ({
      exerciseId: target.exerciseId,
      exerciseName: target.exerciseName,
      classification: target.classification,
      decision: target.decision,
      decisionSource: summary.nextTarget.decisionSource ?? 'DETERMINISTIC',
      target: target.targetText,
      progressionLever: target.progressionLever,
      explanation: target.explanation,
      whyThisTarget: target.whyThisTarget ?? target.reason ?? target.explanation,
      safetyNote: target.safetyNote,
      benchmarkCooldownDays: target.benchmarkCooldownDays,
    })),
  };
}

function toDifficulty(classification: SessionSummaryDto['nextTarget']['classification']) {
  return classification === 'DELOAD' ? 'FAILED' : classification;
}
