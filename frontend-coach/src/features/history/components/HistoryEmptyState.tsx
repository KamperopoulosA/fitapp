import { Link } from 'react-router-dom';
import { Card } from '../../../shared/components/Card';

type HistoryEmptyStateProps = {
  isFiltered?: boolean;
  onClearFilter?: () => void;
};

export function HistoryEmptyState({ isFiltered = false, onClearFilter }: HistoryEmptyStateProps) {
  return (
    <Card title={isFiltered ? 'No matching sessions' : 'No sessions yet'}>
      <p className="text-sm text-[var(--muted)]">
        {isFiltered
          ? 'Try a different template or exercise filter.'
          : 'Finish an active session to build your history.'}
      </p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {isFiltered ? (
          <button
            className="rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
            type="button"
            onClick={onClearFilter}
          >
            Clear Filter
          </button>
        ) : (
          <Link
            to="/templates"
            className="inline-flex justify-center rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            Choose Template
          </Link>
        )}
        <Link
          to="/today"
          className="inline-flex justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-bold text-[var(--text)] hover:bg-[var(--subtle)]"
        >
          Return to Today
        </Link>
      </div>
    </Card>
  );
}

