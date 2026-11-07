import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { PlannedSet, SetLog } from '../types';

export type WorkoutSuggestionTone = 'on-track' | 'caution' | 'protect';

export type WorkoutSuggestion = {
  title: string;
  message: string;
  reason: string;
  tone: WorkoutSuggestionTone;
};

type WorkoutSuggestionCardProps = {
  currentSet: PlannedSet;
  plannedSets: PlannedSet[];
  logs: SetLog[];
};

const toneLabel: Record<WorkoutSuggestionTone, string> = {
  'on-track': 'On track',
  caution: 'Caution',
  protect: 'Protect',
};

const toneClass: Record<WorkoutSuggestionTone, string> = {
  'on-track': 'bg-[var(--positive-bg)] text-[var(--accent)]',
  caution: 'bg-amber-50 text-amber-900',
  protect: 'bg-rose-50 text-rose-900',
};

type WorkoutSuggestionContentProps = {
  suggestion: WorkoutSuggestion;
  compact?: boolean;
};

export function WorkoutSuggestionCard({ currentSet, plannedSets, logs }: WorkoutSuggestionCardProps) {
  const suggestion = buildWorkoutSuggestion(currentSet, plannedSets, logs);

  if (!suggestion) {
    return null;
  }

  return (
    <Card title={suggestion.title} action={<StatusPill label={toneLabel[suggestion.tone]} tone="review" />}>
      <WorkoutSuggestionContent suggestion={suggestion} />
    </Card>
  );
}

export function WorkoutSuggestionInline({ suggestion }: WorkoutSuggestionContentProps) {
  return (
    <section className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-black text-[var(--text)]">{suggestion.title}</h3>
        <StatusPill label={toneLabel[suggestion.tone]} tone="review" />
      </div>
      <WorkoutSuggestionContent suggestion={suggestion} compact />
    </section>
  );
}

function WorkoutSuggestionContent({ suggestion, compact = false }: WorkoutSuggestionContentProps) {
  return (
    <>
      <div className={`rounded-lg ${compact ? 'mt-3 p-3' : 'p-4'} ${toneClass[suggestion.tone]}`}>
        <p className={compact ? 'text-sm font-bold' : 'text-base font-bold'}>{suggestion.message}</p>
      </div>
      <details className={`${compact ? 'mt-2 p-3' : 'mt-3 p-3'} rounded-md border border-[var(--border)] bg-[var(--subtle)]`}>
        <summary className="cursor-pointer text-sm font-bold text-[var(--text)]">Why?</summary>
        <p className="mt-2 text-sm text-[var(--muted)]">{suggestion.reason}</p>
      </details>
    </>
  );
}

export function buildWorkoutSuggestion(currentSet: PlannedSet, plannedSets: PlannedSet[], logs: SetLog[]): WorkoutSuggestion | null {
  const blockSets = plannedSets.filter((set) => set.blockId === currentSet.blockId);
  const blockLogs = logs.filter((log) => log.blockId === currentSet.blockId);
  const midpoint = Math.ceil(blockSets.length / 2);

  if (blockSets.length < 2 || blockLogs.length < midpoint) {
    return null;
  }

  const targetValue = currentSet.target.value;
  const failedCount = blockLogs.filter((log) => log.status === 'FAILED').length;
  const skippedCount = blockLogs.filter((log) => log.status === 'SKIPPED').length;
  const belowTargetCount = blockLogs.filter((log) => log.status === 'COMPLETED' && log.completedValue < log.plannedValue).length;
  const averageCompleted = blockLogs.reduce((sum, log) => sum + log.completedValue, 0) / blockLogs.length;
  const missCount = failedCount + skippedCount + belowTargetCount;
  const reason = `${currentSet.exerciseName}: ${blockLogs.length}/${blockSets.length} sets logged, ${missCount} misses, average ${formatNumber(
    averageCompleted,
  )} vs planned ${targetValue} ${currentSet.target.unit}.`;

  if (skippedCount > 0) {
    return {
      title: 'Mid-workout suggestion',
      message: 'Skipped set logged. Keep the next set conservative.',
      reason,
      tone: 'protect',
    };
  }

  if (missCount >= 2 || averageCompleted <= targetValue - 2) {
    return {
      title: 'Mid-workout suggestion',
      message: 'Protect the session. Consider repeating the target reps or marking failed if form drops.',
      reason,
      tone: 'protect',
    };
  }

  if (missCount === 1 || averageCompleted < targetValue) {
    return {
      title: 'Mid-workout suggestion',
      message: 'Small drop detected. Aim to hold quality before chasing extra reps.',
      reason,
      tone: 'caution',
    };
  }

  return {
    title: 'Mid-workout suggestion',
    message: 'On track. Keep the target steady for the next sets.',
    reason,
    tone: 'on-track',
  };
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
