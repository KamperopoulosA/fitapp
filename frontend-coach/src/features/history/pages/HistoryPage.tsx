import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { mockHistorySessions } from '../api/mockHistorySessions';
import { HistoryEmptyState } from '../components/HistoryEmptyState';
import { HistoryFilter } from '../components/HistoryFilter';
import { HistorySessionCard } from '../components/HistorySessionCard';

const allFilter = 'All';

export function HistoryPage() {
  const [filter, setFilter] = useState(allFilter);
  const filterOptions = useMemo(
    () => [
      allFilter,
      ...Array.from(
        new Set(mockHistorySessions.flatMap((session) => [session.templateName, session.mainExercise])),
      ),
    ],
    [],
  );
  const visibleSessions =
    filter === allFilter
      ? mockHistorySessions
      : mockHistorySessions.filter((session) => session.templateName === filter || session.mainExercise === filter);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">History</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">Previous density sessions</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          See what you did before, the target it produced, and what to do next.
        </p>
      </div>

      {mockHistorySessions.length > 0 && (
        <HistoryFilter options={filterOptions} value={filter} onChange={setFilter} />
      )}

      {mockHistorySessions.length === 0 ? (
        <HistoryEmptyState />
      ) : visibleSessions.length === 0 ? (
        <HistoryEmptyState isFiltered onClearFilter={() => setFilter(allFilter)} />
      ) : (
        <div className="space-y-3">
          {visibleSessions.map((session) => (
            <HistorySessionCard key={session.id} session={session} />
          ))}
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/today"
          className="inline-flex justify-center rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
        >
          Return to Today
        </Link>
        <Link
          to="/templates"
          className="inline-flex justify-center rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          Choose Template
        </Link>
      </div>
    </div>
  );
}

