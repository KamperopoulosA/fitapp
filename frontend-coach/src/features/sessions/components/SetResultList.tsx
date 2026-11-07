import { Card } from '../../../shared/components/Card';
import type { SessionResult, SessionSetResult } from '../types';

type SetResultListProps = {
  result: SessionResult;
};

const statusClasses: Record<SessionSetResult['status'], string> = {
  COMPLETED: 'bg-[var(--positive-bg)] text-[var(--accent)] ring-teal-200',
  FAILED: 'bg-amber-50 text-amber-900 ring-amber-200',
  SKIPPED: 'bg-[var(--subtle)] text-[var(--text)] ring-slate-200',
};

export function SetResultList({ result }: SetResultListProps) {
  const loadText = (set: SessionSetResult) => {
    if (set.usedBodyweightFallback) {
      return ' BW fallback';
    }
    if (set.loadKg == null) {
      return '';
    }
    return ` +${set.loadKg}kg`;
  };

  return (
    <Card title={result.completedBlock}>
      <div className="space-y-2">
        {result.sets.map((set) => (
          <div
            key={set.id}
            className="grid gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-sm sm:grid-cols-[80px_1fr_auto]"
          >
            <p className="font-bold text-[var(--text)]">Set {set.setNumber}</p>
            <p className="text-[var(--muted)]">
              Planned {set.plannedValue} {set.plannedUnit} - completed {set.completedValue} {set.plannedUnit}
              {loadText(set)}
              {set.variationName ? ` / ${set.variationName}` : ''}
            </p>
            <span
              className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${statusClasses[set.status]}`}
            >
              {set.status}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
