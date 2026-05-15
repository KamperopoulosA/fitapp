import { Card } from '../../../shared/components/Card';
import type { SessionResult, SessionSetResult } from '../types';

type SetResultListProps = {
  result: SessionResult;
};

const statusClasses: Record<SessionSetResult['status'], string> = {
  COMPLETED: 'bg-teal-50 text-teal-900 ring-teal-200',
  FAILED: 'bg-amber-50 text-amber-900 ring-amber-200',
  SKIPPED: 'bg-slate-100 text-slate-800 ring-slate-200',
};

export function SetResultList({ result }: SetResultListProps) {
  const loadText = (set: SessionSetResult) => {
    if (set.usedBodyweightFallback) {
      return ' BW fallback';
    }
    if (set.loadKg === undefined) {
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
            className="grid gap-2 rounded-md border border-slate-200 bg-white p-3 text-sm sm:grid-cols-[80px_1fr_auto]"
          >
            <p className="font-bold text-slate-950">Set {set.setNumber}</p>
            <p className="text-slate-700">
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
