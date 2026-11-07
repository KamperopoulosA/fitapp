import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { HistoryEmptyState } from '../components/HistoryEmptyState';
import { HistoryFilter } from '../components/HistoryFilter';
import { HistorySessionCard } from '../components/HistorySessionCard';
import { useExerciseTrendQuery, useHistorySessionsQuery } from '../hooks';

const allFilter = 'All';

export function HistoryPage() {
  const [filter, setFilter] = useState(allFilter);
  const historyQuery = useHistorySessionsQuery();
  const sessions = historyQuery.data ?? [];
  const trendQuery = useExerciseTrendQuery(sessions[0]?.mainExerciseId);
  const filterOptions = useMemo(
    () => [
      allFilter,
      ...Array.from(
        new Set(sessions.map((session) => session.templateName)),
      ),
    ],
    [sessions],
  );
  const visibleSessions =
    filter === allFilter
      ? sessions
      : sessions.filter((session) => session.templateName === filter);

  return (
    <div className="space-y-6">
      <div>
        <p className="section-kicker">History</p>
        <h2 className="mt-3 text-3xl font-black text-[var(--text)] sm:text-5xl">Previous density sessions</h2>
        <p className="mt-3 max-w-2xl text-base font-medium leading-7 text-[var(--muted)]">
          See what you did before, the target it produced, and what to do next.
        </p>
      </div>

      {historyQuery.isLoading ? (
        <Card title="Loading history" action={<StatusPill label="Loading" tone="muted" />}>
          <p className="text-sm text-[var(--muted)]">Getting previous sessions from the API.</p>
        </Card>
      ) : historyQuery.isError ? (
        <ApiErrorCard title="History unavailable" message={historyQuery.error.message} actionHref="/today" />
      ) : sessions.length > 0 ? (
        <div className="space-y-4">
          {trendQuery.data && (
            <Card title="Exercise Progress" action={<StatusPill label={trendQuery.data.trendText} tone="review" />}>
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="metric-tile">
                  <p className="text-sm text-[var(--muted)]">{trendQuery.data.exerciseName}</p>
                  <p className="text-2xl font-black text-[var(--text)]">{trendQuery.data.currentTotalReps}</p>
                </div>
                <div className="rounded-lg bg-[var(--positive-bg)] p-4">
                  <p className="text-sm text-[var(--muted)]">Previous</p>
                  <p className="text-2xl font-black text-[var(--text)]">{trendQuery.data.previousTotalReps}</p>
                </div>
                <div className="rounded-lg bg-[var(--work-bg)] p-4">
                  <p className="text-sm text-[var(--muted)]">Target complete</p>
                  <p className="text-2xl font-black text-[var(--text)]">{trendQuery.data.completedTargetPercent}%</p>
                </div>
                <Link className="primary-button" to={`/history/exercises/${trendQuery.data.exerciseId}`}>
                  Open Timeline
                </Link>
              </div>
            </Card>
          )}
          <HistoryFilter options={filterOptions} value={filter} onChange={setFilter} />
        </div>
      ) : null}

      {!historyQuery.isLoading && !historyQuery.isError && sessions.length === 0 ? (
        <HistoryEmptyState />
      ) : !historyQuery.isLoading && !historyQuery.isError && visibleSessions.length === 0 ? (
        <HistoryEmptyState isFiltered onClearFilter={() => setFilter(allFilter)} />
      ) : !historyQuery.isLoading && !historyQuery.isError ? (
        <div className="space-y-3">
          {visibleSessions.map((session) => (
            <HistorySessionCard key={session.id} session={session} />
          ))}
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/today"
          className="primary-button"
        >
          Return to Today
        </Link>
        <Link
          to="/templates"
          className="secondary-button"
        >
          Choose Template
        </Link>
      </div>
    </div>
  );
}
