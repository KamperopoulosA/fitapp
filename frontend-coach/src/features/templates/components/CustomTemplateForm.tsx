import { useState, type FormEvent } from 'react';
import { Card } from '../../../shared/components/Card';
import type { CreateTemplateInput } from '../api/templatesApi';

type ExerciseBlockForm = {
  id: string;
  name: string;
  sets: string;
  targetValue: string;
};

type CustomTemplateFormProps = {
  onCreate: (input: CreateTemplateInput) => Promise<unknown>;
  isPending: boolean;
  error?: Error | null;
};

const initialBlocks: ExerciseBlockForm[] = [
  {
    id: crypto.randomUUID(),
    name: 'Ring Push-Up',
    sets: '10',
    targetValue: '8',
  },
  {
    id: crypto.randomUUID(),
    name: 'Pike Push-Up',
    sets: '10',
    targetValue: '5',
  },
];

export function CustomTemplateForm({ onCreate, isPending, error }: CustomTemplateFormProps) {
  const [name, setName] = useState('Custom Density Block');
  const [blocks, setBlocks] = useState<ExerciseBlockForm[]>(initialBlocks);
  const [workTime, setWorkTime] = useState('00:45');
  const [restTime, setRestTime] = useState('00:15');
  const [formError, setFormError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('Enter a routine name.');
      return;
    }
    const workSeconds = parseTimeToSeconds(workTime, 45);
    const restSeconds = parseTimeToSeconds(restTime, 15);
    const parsedBlocks = blocks
      .filter((block) => block.name.trim())
      .map((block) => ({
        ...block,
        parsedSets: parsePositiveInteger(block.sets),
        parsedTargetValue: parsePositiveInteger(block.targetValue),
      }));

    if (parsedBlocks.length === 0) {
      setFormError('Add at least one exercise block.');
      return;
    }

    const invalidBlock = parsedBlocks.find((block) => block.parsedSets === undefined || block.parsedTargetValue === undefined);

    if (invalidBlock) {
      setFormError('Each exercise block needs sets and reps of 1 or more.');
      return;
    }

    setFormError('');

    const totalSets = parsedBlocks.reduce((sum, block) => sum + block.parsedSets!, 0);

    try {
      await onCreate({
      name,
      category: 'PUSH',
      focus: `${parsedBlocks.map((block) => block.name).join(' + ')} density practice`,
      intervalType: 'EMOM',
      estimatedDurationMinutes: Math.max(Math.round((totalSets * (workSeconds + restSeconds)) / 60), 1),
      workSeconds,
      restSeconds,
      progressionMode: 'VOLUME_FIRST',
      exercises: parsedBlocks.map((block) => ({
          name: block.name,
          sets: block.parsedSets!,
          targetValue: block.parsedTargetValue!,
          targetUnit: 'REPS',
          intervalLabel: workSeconds + restSeconds === 60 ? 'Every minute' : `Every ${formatTimeInput(String(workSeconds + restSeconds), 60)}`,
          progressionProfile: 'GENERAL',
          exerciseFamily: block.name,
          variationName: block.name,
          variationRank: 1,
          benchmarkEligible: false,
        })),
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The routine could not be saved. Please try again.');
    }
  };

  return (
    <Card title="Work and rest intervals">
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-semibold text-[var(--muted)] sm:col-span-3 lg:col-span-1">
            Name
            <input
              className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="text-sm font-semibold text-[var(--muted)]">
            Work time
            <input
              className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2"
              inputMode="numeric"
              placeholder="00:45"
              value={workTime}
              onBlur={() => setWorkTime(formatTimeInput(workTime, 45))}
              onChange={(event) => setWorkTime(event.target.value)}
            />
          </label>
          <label className="text-sm font-semibold text-[var(--muted)]">
            Rest time
            <input
              className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2"
              inputMode="numeric"
              placeholder="00:15"
              value={restTime}
              onBlur={() => setRestTime(formatTimeInput(restTime, 15))}
              onChange={(event) => setRestTime(event.target.value)}
            />
          </label>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold uppercase text-teal-700">Exercise blocks</p>
            <button
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)] hover:bg-[var(--subtle)]"
              type="button"
              onClick={() =>
                setBlocks((currentBlocks) => [
                  ...currentBlocks,
                  {
                    id: crypto.randomUUID(),
                    name: 'New Exercise',
                    sets: '5',
                    targetValue: '5',
                  },
                ])
              }
            >
              Add Block
            </button>
          </div>

          {blocks.map((block, index) => (
            <div key={block.id} className="rounded-md border border-[var(--border)] bg-[var(--subtle)] p-3">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-bold text-[var(--text)]">Block {index + 1}</p>
                <button
                  className="rounded-md px-2 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:text-slate-400 disabled:hover:bg-transparent"
                  disabled={blocks.length === 1}
                  type="button"
                  onClick={() => setBlocks((currentBlocks) => currentBlocks.filter((item) => item.id !== block.id))}
                >
                  Remove
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[1fr_96px_96px]">
                <label className="text-sm font-semibold text-[var(--muted)]">
                  Exercise
                  <input
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                    value={block.name}
                    onChange={(event) =>
                      setBlocks((currentBlocks) =>
                        currentBlocks.map((item) =>
                          item.id === block.id ? { ...item, name: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="text-sm font-semibold text-[var(--muted)]">
                  Sets
                  <input
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    type="text"
                    value={block.sets}
                    onChange={(event) =>
                      setBlocks((currentBlocks) =>
                        currentBlocks.map((item) =>
                          item.id === block.id ? { ...item, sets: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="text-sm font-semibold text-[var(--muted)]">
                  Reps
                  <input
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    type="text"
                    value={block.targetValue}
                    onChange={(event) =>
                      setBlocks((currentBlocks) =>
                        currentBlocks.map((item) =>
                          item.id === block.id
                            ? { ...item, targetValue: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        <button
          className="w-full rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
          disabled={isPending || blocks.every((block) => !block.name.trim())}
          type="submit"
        >
          {isPending ? 'Saving...' : 'Save timed routine'}
        </button>
      </form>
      {formError && <p className="mt-3 text-sm font-semibold text-rose-700">{formError}</p>}
      {error && <p className="mt-3 text-sm font-semibold text-rose-700">{error.message}</p>}
    </Card>
  );
}

function parsePositiveInteger(value: string) {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return undefined;
  }

  const parsedValue = Number(trimmed);

  return parsedValue >= 1 ? parsedValue : undefined;
}

function parseTimeToSeconds(value: string, fallbackSeconds: number) {
  const trimmed = value.trim();
  const parts = trimmed.split(':');

  if (parts.length === 2) {
    const minutes = Number(parts[0]);
    const seconds = Number(parts[1]);
    if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
      return Math.max(minutes * 60 + seconds, fallbackSeconds === 0 ? 0 : 1);
    }
  }

  const seconds = Number(trimmed);
  if (Number.isFinite(seconds)) {
    return Math.max(seconds, fallbackSeconds === 0 ? 0 : 1);
  }

  return fallbackSeconds;
}

function formatTimeInput(value: string, fallbackSeconds: number) {
  const totalSeconds = parseTimeToSeconds(value, fallbackSeconds);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
