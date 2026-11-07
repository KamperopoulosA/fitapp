import { useMemo, useState } from 'react';
import { StrengthProgressPanel } from '../../strength/StrengthProgressPanel';
import { Link } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { Tabs } from '../../../shared/components/Tabs';
import { useHistorySessionsQuery } from '../../history/hooks';
import { useExerciseProgressQuery, useProgressOverviewQuery } from '../hooks';
import { HistorySessionCard } from '../../history/components/HistorySessionCard';

const progressTabs = [
  { value: 'Strength', label: 'Strength' },
  { value: 'Timed', label: 'Timed' },
  { value: 'History', label: 'History' },
] as const;

export function ProgressPage() {
  const [view, setView] = useState<'Strength' | 'Timed' | 'History'>('Strength');
  const [mode, setMode] = useState('All');
  const history = useHistorySessionsQuery();
  return <div className="space-y-5"><div><p className="section-kicker">Progress</p><h1 className="page-title">Your training record</h1></div>
    <Tabs label="Progress views" items={progressTabs} value={view} onChange={setView}>
    {view === 'Strength' ? <StrengthProgressPanel /> : view === 'Timed' ? <TimedProgress /> : <section className="space-y-3">
      <label className="block text-sm">Workout mode<select className="form-input" value={mode} onChange={e => setMode(e.target.value)}><option>All</option><option value="STRENGTH">Strength</option><option value="TIMED">Timed</option></select></label>
      {history.isPending && <p role="status">Loading history...</p>}{history.isError && <p role="alert">{history.error.message}</p>}
      {history.data?.filter(s => mode === 'All' || (s.workoutMode ?? 'TIMED') === mode).map(s => <HistorySessionCard key={s.id} session={s} />)}
      {!history.isPending && !history.data?.length && <p>No completed workouts yet.</p>}
    </section>}
    </Tabs>
  </div>;
}

function TimedProgress() {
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
  const latestWorkout = ({
    EASY: 'Rated easy',
    NORMAL: 'On target',
    HARD: 'Challenging',
    FAILED: 'Below target',
    DELOAD: 'Lighter training suggested',
  } as Record<string, string>)[overview?.latestClassification ?? ''] ?? 'No result yet';
  const recovery = !overview ? 'Loading' : overview.recoveryFlag === 'Ready' ? 'No warning'
    : overview.recoveryFlag === 'Watch recovery' ? 'Check how you feel' : 'Not enough data';

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Progress</p>
          <h2 className="page-title">Trends, recovery, benchmarks</h2>
        </div>
      </div>

      {overviewQuery.isError ? (
        <ApiErrorCard title="Progress unavailable" message={overviewQuery.error.message} actionHref="/history" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(overview?.metrics ?? []).map((metric) => (
              <section key={metric.label} className="metric-panel">
                <p className="text-sm font-semibold text-[var(--muted)]">{metric.label === 'Logging completeness' ? 'Sets recorded' : metric.label}</p>
                <p className="mt-2 text-3xl font-black tabular-nums text-[var(--text)]">{metric.label === 'Recovery' ? recovery : metric.value}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{metric.label === 'Logging completeness' ? 'Of all planned sets in finished workouts' : metric.label === 'Recovery' ? 'Based on logged effort and sets below target or skipped' : metric.detail}</p>
              </section>
            ))}
            {!overview && [1, 2, 3, 4].map((item) => (
              <section key={item} className="metric-panel">
                <p className="text-sm font-semibold text-[var(--muted)]">Loading metric...</p>
              </section>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
            <Card title="How your workouts went">
              <p className="mb-4 rounded-lg bg-[var(--canvas)] px-4 py-3 text-sm font-bold leading-6 text-[var(--text)]">
                {overview?.completedSessions
                  ? `${overview.completedSessions} finished workouts. ${overview.adherencePercent}% of planned sets have a recorded result, including skipped sets.`
                  : 'Finish a workout to see your results here.'}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric label="Done" value={overview?.completedSets ?? 0} />
                <Metric label="Below target" value={overview?.failedSets ?? 0} />
                <Metric label="Skipped" value={overview?.skippedSets ?? 0} />
              </div>
              <progress className="mt-4 w-full accent-[var(--accent)]" aria-label="Planned sets recorded" max={100} value={Math.min(overview?.adherencePercent ?? 0, 100)} />
              <p className="mt-3 text-sm font-semibold leading-6 text-[var(--muted)]">
                Latest workout: {latestWorkout}
              </p>
            </Card>

            <Card title="Exercise trend" action={<StatusPill label="Per exercise" tone="review" />}>
              <select
                className="mb-4 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm font-bold text-[var(--text)]"
                value={selectedExerciseId ?? ''}
                onChange={(event) => setExerciseId(event.target.value)}
              >
                {exerciseOptions.length === 0 && <option value="">No exercise history yet</option>}
                {exerciseOptions.map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
              {exerciseProgressQuery.isLoading ? (
                <p className="text-sm font-semibold text-[var(--muted)]">Loading exercise trend...</p>
              ) : exerciseProgressQuery.isError ? (
                <p className="text-sm font-bold text-rose-700">{exerciseProgressQuery.error.message}</p>
              ) : exerciseProgressQuery.data ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <Metric label="Latest" value={exerciseProgressQuery.data.latestSessionReps} />
                  <Metric label="Best" value={exerciseProgressQuery.data.bestSessionReps} />
                  <Metric label="Total" value={exerciseProgressQuery.data.totalCompletedReps} />
                  <p className="sm:col-span-3 rounded-lg bg-[var(--canvas)] px-4 py-3 text-sm font-bold text-[var(--text)]">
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
    <div className="rounded-lg bg-[var(--canvas)] p-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-2xl font-black tabular-nums text-[var(--text)]">{value}</p>
    </div>
  );
}
