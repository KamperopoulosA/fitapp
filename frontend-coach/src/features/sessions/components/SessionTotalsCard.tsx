import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { SessionResult } from '../types';

type SessionTotalsCardProps = {
  result: SessionResult;
};

export function SessionTotalsCard({ result }: SessionTotalsCardProps) {
  const totalCompleted = result.sets.reduce((sum, set) => sum + set.completedValue, 0);
  const completedSets = result.sets.filter((set) => set.status === 'COMPLETED').length;
  const failedSets = result.sets.filter((set) => set.status === 'FAILED').length;
  const skippedSets = result.sets.filter((set) => set.status === 'SKIPPED').length;

  return (
    <Card title="Today" action={<StatusPill label={`Difficulty ${result.difficulty}`} tone="work" />}>
      <div className="rounded-md bg-[#fff8ec] p-3">
        <p className="text-sm text-slate-500">Planned target</p>
        <p className="mt-1 text-lg font-bold text-slate-950">{result.plannedTarget}</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-sm text-slate-500">Planned reps</p>
          <p className="text-2xl font-bold text-slate-950">{result.totalPlannedValue}</p>
        </div>
        <div className="rounded-md bg-teal-50 p-3">
          <p className="text-sm text-slate-500">Completed reps</p>
          <p className="text-2xl font-bold text-slate-950">{totalCompleted}</p>
        </div>
        <div className="rounded-md bg-teal-50 p-3">
          <p className="text-sm text-slate-500">Completed sets</p>
          <p className="text-2xl font-bold text-slate-950">{completedSets}</p>
        </div>
        <div className="rounded-md bg-amber-50 p-3">
          <p className="text-sm text-slate-500">Failed sets</p>
          <p className="text-2xl font-bold text-slate-950">{failedSets}</p>
        </div>
        <div className="rounded-md bg-slate-100 p-3">
          <p className="text-sm text-slate-500">Skipped sets</p>
          <p className="text-2xl font-bold text-slate-950">{skippedSets}</p>
        </div>
      </div>
    </Card>
  );
}
