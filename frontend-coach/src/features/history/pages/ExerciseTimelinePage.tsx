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
        <p className="text-sm text-slate-600">Getting exercise history from completed sessions.</p>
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
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Exercise timeline</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">{trend?.exerciseName ?? 'Exercise'}</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Previous target, completed result, and the next exact target for this exercise.
        </p>
      </div>

      {trend && (
        <Card title="Volume trend" action={<StatusPill label={trend.trendText} tone="review" />}>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-sm text-slate-500">Current reps</p>
              <p className="text-2xl font-bold text-slate-950">{trend.currentTotalReps}</p>
            </div>
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-sm text-slate-500">Previous reps</p>
              <p className="text-2xl font-bold text-slate-950">{trend.previousTotalReps}</p>
            </div>
            <div className="rounded-md bg-teal-50 p-3">
              <p className="text-sm text-slate-500">Weighted reps</p>
              <p className="text-2xl font-bold text-slate-950">{trend.currentWeightedReps}</p>
            </div>
            <div className="rounded-md bg-[#fff8ec] p-3">
              <p className="text-sm text-slate-500">Target complete</p>
              <p className="text-2xl font-bold text-slate-950">{trend.completedTargetPercent}%</p>
            </div>
          </div>
        </Card>
      )}

      {items.length === 0 ? (
        <Card title="No exercise sessions" action={<StatusPill label="Empty" tone="muted" />}>
          <p className="text-sm text-slate-600">Complete a session with this exercise to build the timeline.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Link
              key={item.sessionId}
              className="block rounded-lg border border-slate-200 bg-white p-4 shadow-soft hover:bg-slate-50"
              to={`/sessions/summary?sessionId=${item.sessionId}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-500">{item.date}</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-950">{item.templateName}</h3>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
                  {item.classification}
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-md bg-slate-50 p-3">
                  <p className="text-sm text-slate-500">Previous target</p>
                  <p className="font-bold text-slate-950">{item.plannedTarget}</p>
                </div>
                <div className="rounded-md bg-teal-50 p-3">
                  <p className="text-sm text-slate-500">Completed</p>
                  <p className="font-bold text-slate-950">{item.completedResult}</p>
                </div>
                <div className="rounded-md bg-[#fff8ec] p-3">
                  <p className="text-sm text-slate-500">Next target</p>
                  <p className="font-bold text-slate-950">{item.nextTargetText}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Link
        to="/history"
        className="inline-flex w-full justify-center rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 sm:w-auto"
      >
        Back to History
      </Link>
    </div>
  );
}
