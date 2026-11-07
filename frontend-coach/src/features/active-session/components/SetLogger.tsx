import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { PlannedSet, SetStatus } from '../types';
import type { WorkoutTemplate } from '../../templates/types';
import { WorkoutSuggestionInline, type WorkoutSuggestion } from './WorkoutSuggestionCard';

type SetLoggerProps = {
  currentSet: PlannedSet;
  intervalType: WorkoutTemplate['intervalType'];
  completedValue: string;
  completedValueError?: string;
  suggestion?: WorkoutSuggestion | null;
  loadKg?: number;
  variationName: string;
  usedBodyweightFallback: boolean;
  onCompletedValueChange: (value: string) => void;
  onLoadKgChange: (value?: number) => void;
  onVariationNameChange: (value: string) => void;
  onUsedBodyweightFallbackChange: (value: boolean) => void;
  onSaveSet: (status: SetStatus) => void;
};

export function SetLogger({
  currentSet,
  intervalType,
  completedValue,
  completedValueError,
  suggestion,
  loadKg,
  variationName,
  usedBodyweightFallback,
  onCompletedValueChange,
  onLoadKgChange,
  onVariationNameChange,
  onUsedBodyweightFallbackChange,
  onSaveSet,
}: SetLoggerProps) {
  const showLoadControls = currentSet.defaultLoadKg !== undefined || currentSet.variationRank > 0;
  const parsedCompletedValue = parseIntegerInput(completedValue);
  const completedValueForSteppers = parsedCompletedValue ?? 0;

  return (
    <Card title="Log this set" action={<StatusPill label={intervalType} tone="muted" />}>
      <button
        className="teal-button mb-4 w-full"
        type="button"
        onClick={() => onSaveSet('COMPLETED')}
      >
        HIT {currentSet.target.value} {currentSet.target.unit.toUpperCase()}
      </button>
      <div className="mb-4 grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-4 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[var(--muted)]">Exercise</p>
          <p className="mt-1 truncate text-base font-black text-[var(--text)]">{currentSet.exerciseName}</p>
        </div>
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[var(--muted)]">Planned</p>
          <p className="mt-1 text-base font-black text-[var(--text)]">{currentSet.target.value} {currentSet.target.unit}</p>
        </div>
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[var(--muted)]">Variation</p>
          <p className="mt-1 truncate text-base font-black text-[var(--text)]">{variationName || currentSet.variationName}</p>
        </div>
      </div>
      {suggestion && <WorkoutSuggestionInline suggestion={suggestion} />}
      <label className="mt-5 block text-sm font-black uppercase tracking-[0.12em] text-[var(--muted)]" htmlFor="completed-value">
        Completed {currentSet.target.unit}
      </label>
      <div className="mt-2 grid max-w-full grid-cols-[minmax(52px,64px)_minmax(0,1fr)_minmax(52px,64px)] gap-2 sm:gap-3">
        <button
          className="secondary-button min-w-0 px-0 text-xl"
          type="button"
          onClick={() => onCompletedValueChange(String(Math.max(completedValueForSteppers - 1, 0)))}
        >
          -1
        </button>
        <input
          id="completed-value"
          className="min-h-14 min-w-0 max-w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-center text-3xl font-black tabular-nums text-[var(--text)]"
          inputMode="numeric"
          pattern="[0-9]*"
          type="text"
          value={completedValue}
          onChange={(event) => onCompletedValueChange(event.target.value)}
        />
        <button
          className="secondary-button min-w-0 px-0 text-xl"
          type="button"
          onClick={() => onCompletedValueChange(String(completedValueForSteppers + 1))}
        >
          +1
        </button>
      </div>
      {completedValueError && <p className="mt-2 field-error" role="alert">{completedValueError}</p>}
      {showLoadControls ? (
        <details className="mt-4 max-w-full rounded-lg border border-[var(--border)] bg-[var(--subtle)] p-4">
          <summary className="cursor-pointer text-sm font-black uppercase tracking-[0.08em] text-[var(--text)]">Adjust load / variation</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="block text-sm font-semibold text-[var(--muted)]" htmlFor="set-load">
            Load kg
            <input
              id="set-load"
              className="mt-1 w-full min-w-0 rounded-lg border border-[var(--border)] px-3 py-3 text-base font-bold"
              min={0}
              step={0.5}
              type="number"
              value={loadKg ?? ''}
              onChange={(event) => {
                const nextValue = event.target.valueAsNumber;
                onLoadKgChange(Number.isNaN(nextValue) ? undefined : Math.max(nextValue, 0));
              }}
            />
          </label>
          <label className="block text-sm font-semibold text-[var(--muted)]" htmlFor="set-variation">
            Variation
            <input
              id="set-variation"
              className="mt-1 w-full min-w-0 rounded-lg border border-[var(--border)] px-3 py-3 text-base font-bold"
              type="text"
              value={variationName}
              onChange={(event) => onVariationNameChange(event.target.value)}
            />
          </label>
          <label className="flex items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm font-bold text-[var(--muted)]">
            <input
              checked={usedBodyweightFallback}
              className="size-4"
              type="checkbox"
              onChange={(event) => onUsedBodyweightFallbackChange(event.target.checked)}
            />
            BW fallback
          </label>
        </div>
        </details>
      ) : null}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          className="secondary-button"
          type="button"
          onClick={() => onCompletedValueChange(String(completedValueForSteppers + 1))}
        >
          +1
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onCompletedValueChange(String(Math.max(completedValueForSteppers - 1, 0)))}
        >
          -1
        </button>
        <button
          className="min-h-12 rounded-lg bg-[var(--work-bg)] px-4 py-2 text-sm font-semibold text-[var(--work-text)]"
          type="button"
          onClick={() => onSaveSet('FAILED')}
        >
          Failed
        </button>
        <button
          className="secondary-button"
          type="button"
          onClick={() => onSaveSet('SKIPPED')}
        >
          Skip
        </button>
      </div>
    </Card>
  );
}

function parseIntegerInput(value: string) {
  if (!/^\d+$/.test(value.trim())) {
    return undefined;
  }

  return Number(value);
}
