import { Link, useParams } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useExerciseHistoryQuery, useExerciseTrendQuery } from '../hooks';

export function ExerciseTimelinePage() {
  const { exerciseId } = useParams();
  const historyQuery = useExerciseHistoryQuery(exerciseId);
  const trendQuery = useExerciseTrendQuery(exerciseId);
  const items = historyQuery.data ?? [];
  const trend = trendQuery.data;

  if (historyQuery.isLoading || trendQuery.isLoading) {
    return (
      <Card title="Loading timeline" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm text-[var(--muted)]">Getting exercise history from completed sessions.</p>
      </Card>
    );
  }

  if (historyQuery.isError || trendQuery.isError) {
    return (
      <ApiErrorCard
        title="Timeline unavailable"
        message={historyQuery.error?.message ?? trendQuery.error?.message ?? 'Could not load exercise history.'}
        actionHref="/history"
        actionLabel="Back to History"
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase text-teal-700">Exercise timeline</p>
        <h2 className="mt-1 text-2xl font-bold text-[var(--text)]">{trend?.exerciseName ?? 'Exercise'}</h2>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">
          Previous target, completed result, and the next exact target for this exercise.
        </p>
      </div>

      {trend && (
        <Card title="Volume trend" action={<StatusPill label={trend.trendText} tone="review" />}>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-md bg-[var(--subtle)] p-3">
              <p className="text-sm text-[var(--muted)]">Current reps</p>
              <p className="text-2xl font-bold text-[var(--text)]">{trend.currentTotalReps}</p>
            </div>
            <div className="rounded-md bg-[var(--subtle)] p-3">
              <p className="text-sm text-[var(--muted)]">Previous reps</p>
              <p className="text-2xl font-bold text-[var(--text)]">{trend.previousTotalReps}</p>
            </div>
            <div className="rounded-md bg-[var(--positive-bg)] p-3">
              <p className="text-sm text-[var(--muted)]">Weighted reps</p>
              <p className="text-2xl font-bold text-[var(--text)]">{trend.currentWeightedReps}</p>
            </div>
            <div className="rounded-md bg-[var(--work-bg)] p-3">
              <p className="text-sm text-[var(--muted)]">Target complete</p>
              <p className="text-2xl font-bold text-[var(--text)]">{trend.completedTargetPercent}%</p>
            </div>
          </div>
        </Card>
      )}

      {items.length === 0 ? (
        <Card title="No exercise sessions" action={<StatusPill label="Empty" tone="muted" />}>
          <p className="text-sm text-[var(--muted)]">Complete a session with this exercise to build the timeline.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Link
              key={item.sessionId}
              className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-soft hover:bg-[var(--subtle)]"
              to={`/sessions/summary?sessionId=${item.sessionId}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--muted)]">{item.date}</p>
                  <h3 className="mt-1 text-lg font-bold text-[var(--text)]">{item.templateName}</h3>
                </div>
                <span className="rounded-full bg-[var(--subtle)] px-3 py-1 text-xs font-bold text-[var(--text)]">
                  {item.classification}
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-md bg-[var(--subtle)] p-3">
                  <p className="text-sm text-[var(--muted)]">Previous target</p>
                  <p className="font-bold text-[var(--text)]">{item.plannedTarget}</p>
                </div>
                <div className="rounded-md bg-[var(--positive-bg)] p-3">
                  <p className="text-sm text-[var(--muted)]">Completed</p>
                  <p className="font-bold text-[var(--text)]">{item.completedResult}</p>
                </div>
                <div className="rounded-md bg-[var(--work-bg)] p-3">
                  <p className="text-sm text-[var(--muted)]">Next target</p>
                  <p className="font-bold text-[var(--text)]">{item.nextTargetText}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Link
        to="/history"
        className="inline-flex w-full justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-bold text-[var(--text)] hover:bg-[var(--subtle)] sm:w-auto"
      >
        Back to History
      </Link>
    </div>
  );
}
