import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { SessionResult, SessionVolumeTotal } from '../types';

type SessionTotalsCardProps = {
  result: SessionResult;
};

function formatTotals(totals: SessionVolumeTotal[]) {
  return totals.map((total) => `${total.value} ${total.unit}`).join(' + ');
}

export function SessionTotalsCard({ result }: SessionTotalsCardProps) {
  const completedTotals = result.sets.reduce<SessionVolumeTotal[]>((totals, set) => {
    const existingTotal = totals.find((total) => total.unit === set.plannedUnit);

    if (existingTotal) {
      return totals.map((total) =>
        total.unit === set.plannedUnit ? { ...total, value: total.value + set.completedValue } : total,
      );
    }

    return [...totals, { unit: set.plannedUnit, value: set.completedValue }];
  }, []);
  const isRepsOnly = result.plannedTotals.length === 1 && result.plannedTotals[0].unit === 'reps';
  const completedSets = result.sets.filter((set) => set.status === 'COMPLETED').length;
  const failedSets = result.sets.filter((set) => set.status === 'FAILED').length;
  const skippedSets = result.sets.filter((set) => set.status === 'SKIPPED').length;

  return (
    <Card title="Today" action={<StatusPill label={`Difficulty ${result.difficulty}`} tone="work" />}>
      <div className="rounded-md bg-[var(--work-bg)] p-3">
        <p className="text-sm text-[var(--muted)]">Planned target</p>
        <p className="mt-1 text-lg font-bold text-[var(--text)]">{result.plannedTarget}</p>
        {(result.rpe || result.jointStress || result.energy) && (
          <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
            {[
              result.rpe ? `RPE ${result.rpe}` : null,
              result.jointStress ? `Joint stress ${result.jointStress}` : null,
              result.energy ? `Energy ${result.energy}` : null,
            ]
              .filter(Boolean)
              .join(' / ')}
          </p>
        )}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-md bg-[var(--subtle)] p-3">
          <p className="text-sm text-[var(--muted)]">{isRepsOnly ? 'Planned reps' : 'Planned work'}</p>
          <p className="text-2xl font-bold text-[var(--text)]">{formatTotals(result.plannedTotals)}</p>
        </div>
        <div className="rounded-md bg-[var(--positive-bg)] p-3">
          <p className="text-sm text-[var(--muted)]">{isRepsOnly ? 'Completed reps' : 'Completed work'}</p>
          <p className="text-2xl font-bold text-[var(--text)]">{formatTotals(completedTotals) || '0'}</p>
        </div>
        <div className="rounded-md bg-[var(--positive-bg)] p-3">
          <p className="text-sm text-[var(--muted)]">Completed sets</p>
          <p className="text-2xl font-bold text-[var(--text)]">{completedSets}</p>
        </div>
        <div className="rounded-md bg-amber-50 p-3">
          <p className="text-sm text-[var(--muted)]">Failed sets</p>
          <p className="text-2xl font-bold text-[var(--text)]">{failedSets}</p>
        </div>
        <div className="rounded-md bg-[var(--subtle)] p-3">
          <p className="text-sm text-[var(--muted)]">Skipped sets</p>
          <p className="text-2xl font-bold text-[var(--text)]">{skippedSets}</p>
        </div>
      </div>
    </Card>
  );
}
