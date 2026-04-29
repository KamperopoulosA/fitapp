import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { PlannedSet, SetStatus } from '../types';
import type { WorkoutTemplate } from '../../templates/types';

type SetLoggerProps = {
  currentSet: PlannedSet;
  intervalType: WorkoutTemplate['intervalType'];
  completedValue: number;
  onCompletedValueChange: (value: number) => void;
  onSaveSet: (status: SetStatus) => void;
};

export function SetLogger({
  currentSet,
  intervalType,
  completedValue,
  onCompletedValueChange,
  onSaveSet,
}: SetLoggerProps) {
  return (
    <Card title="Log this set" action={<StatusPill label={intervalType} tone="muted" />}>
      <label className="block text-sm font-semibold text-slate-700" htmlFor="completed-value">
        Completed {currentSet.target.unit}
      </label>
      <div className="mt-2 grid grid-cols-[48px_1fr_48px] gap-2">
        <button
          className="rounded-md border border-slate-300 bg-white text-xl font-bold text-slate-800"
          type="button"
          onClick={() => onCompletedValueChange(Math.max(completedValue - 1, 0))}
        >
          -1
        </button>
        <input
          id="completed-value"
          className="min-h-12 rounded-md border border-slate-300 px-3 text-center text-2xl font-bold tabular-nums"
          min={0}
          type="number"
          value={completedValue}
          onChange={(event) => onCompletedValueChange(Math.max(Number(event.target.value), 0))}
        />
        <button
          className="rounded-md border border-slate-300 bg-white text-xl font-bold text-slate-800"
          type="button"
          onClick={() => onCompletedValueChange(completedValue + 1)}
        >
          +1
        </button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <button
          className="min-h-12 rounded-md bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
          type="button"
          onClick={() => onSaveSet('COMPLETED')}
        >
          COMPLETED
        </button>
        <button
          className="min-h-12 rounded-md bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700"
          type="button"
          onClick={() => onSaveSet('FAILED')}
        >
          FAILED
        </button>
        <button
          className="min-h-12 rounded-md bg-slate-700 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          type="button"
          onClick={() => onSaveSet('SKIPPED')}
        >
          SKIPPED
        </button>
      </div>
    </Card>
  );
}
