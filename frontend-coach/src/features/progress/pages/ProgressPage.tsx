import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useHistorySessionsQuery } from '../../history/hooks';
import { useExerciseProgressQuery, useProgressOverviewQuery } from '../hooks';

export function ProgressPage() {
  const overviewQuery = useProgressOverviewQuery();
  const historyQuery = useHistorySessionsQuery();
  const exerciseOptions = useMemo(
    () => [...new Map((historyQuery.data ?? []).map((session) => [session.mainExerciseId, session.mainExercise])).entries()],
    [historyQuery.data],
  );
  const [exerciseId, setExerciseId] = useState<string | undefined>(exerciseOptions[0]?.[0]);
  const selectedExerciseId = exerciseId ?? exerciseOptions[0]?.[0];
  const exerciseProgressQuery = useExerciseProgressQuery(selectedExerciseId);
  const overview = overviewQuery.data;

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Progress</p>
          <h2 className="page-title">Trends, recovery, benchmarks</h2>
        </div>
        <StatusPill label={overview?.recoveryFlag ?? 'Loading'} tone={overview?.recoveryFlag === 'Ready' ? 'ready' : 'review'} />
      </div>

      {overviewQuery.isError ? (
        <ApiErrorCard title="Progress unavailable" message={overviewQuery.error.message} actionHref="/history" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(overview?.metrics ?? []).map((metric) => (
              <section key={metric.label} className="metric-panel">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#58716c]">{metric.label}</p>
                <p className="mt-2 text-3xl font-black tabular-nums text-[#111318]">{metric.value}</p>
                <p className="mt-1 text-sm font-semibold text-[#686a73]">{metric.detail}</p>
              </section>
            ))}
            {!overview && [1, 2, 3, 4].map((item) => (
              <section key={item} className="metric-panel">
                <p className="text-sm font-semibold text-[#686a73]">Loading metric...</p>
              </section>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
            <Card title="Readiness mix" action={<StatusPill label={overview?.latestClassification ?? 'NO_DATA'} tone="muted" />}>
              <p className="mb-4 rounded-lg bg-[#f8faf8] px-4 py-3 text-sm font-bold leading-6 text-[#30323b]">
                {overview?.completedSessions
                  ? `${overview.completedSessions} completed sessions, ${overview.completedSets} completed sets, and ${overview.adherencePercent}% logging adherence.`
                  : 'Complete a routine to start building readiness and adherence signals.'}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric label="Done" value={overview?.completedSets ?? 0} />
                <Metric label="Failed" value={overview?.failedSets ?? 0} />
                <Metric label="Skipped" value={overview?.skippedSets ?? 0} />
              </div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#eceff0]">
                <div
                  className="h-full bg-[#0f8b7e]"
                  style={{ width: `${Math.min(overview?.adherencePercent ?? 0, 100)}%` }}
                />
              </div>
              <p className="mt-3 text-sm font-semibold leading-6 text-[#686a73]">
                Recovery: {overview?.recoveryFlag ?? 'Loading'} / Latest target classification: {overview?.latestClassification ?? 'NO_DATA'}
              </p>
            </Card>

            <Card title="Exercise trend" action={<StatusPill label="Per exercise" tone="review" />}>
              <select
                className="mb-4 w-full rounded-lg border border-[#d9dde2] bg-white px-3 py-3 text-sm font-bold text-[#30323b]"
                value={selectedExerciseId ?? ''}
                onChange={(event) => setExerciseId(event.target.value)}
              >
                {exerciseOptions.length === 0 && <option value="">No exercise history yet</option>}
                {exerciseOptions.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
              {exerciseProgressQuery.isLoading ? (
                <p className="text-sm font-semibold text-[#686a73]">Loading exercise trend...</p>
              ) : exerciseProgressQuery.isError ? (
                <p className="text-sm font-bold text-rose-700">{exerciseProgressQuery.error.message}</p>
              ) : exerciseProgressQuery.data ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric label="Latest" value={exerciseProgressQuery.data.latestSessionReps} />
                  <Metric label="Best" value={exerciseProgressQuery.data.bestSessionReps} />
                  <Metric label="Total" value={exerciseProgressQuery.data.totalCompletedReps} />
                  <p className="sm:col-span-3 rounded-lg bg-[#f8faf8] px-4 py-3 text-sm font-bold text-[#30323b]">
                    {exerciseProgressQuery.data.trendText} / next: {exerciseProgressQuery.data.latestTargetText}
                  </p>
                  <Link className="secondary-button sm:col-span-3" to={`/exercises/${exerciseProgressQuery.data.exerciseId}`}>
                    Open Exercise Detail
                  </Link>
                </div>
              ) : null}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-[#f8faf8] p-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#58716c]">{label}</p>
      <p className="mt-2 text-2xl font-black tabular-nums text-[#111318]">{value}</p>
    </div>
  );
}
