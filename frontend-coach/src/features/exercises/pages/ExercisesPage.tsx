import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { ExerciseDifficultyDto, ExerciseDto, ExerciseModalityDto } from '../../../shared/api/dtos';
import { useExercisesQuery, useSkillTracksQuery } from '../hooks';

const modalities: Array<ExerciseModalityDto | 'ALL'> = ['ALL', 'BODYWEIGHT', 'WEIGHTED', 'SKILL', 'INTERVAL'];
const difficulties: Array<ExerciseDifficultyDto | 'ALL'> = ['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export function ExercisesPage() {
  const [modality, setModality] = useState<ExerciseModalityDto | 'ALL'>('ALL');
  const [difficulty, setDifficulty] = useState<ExerciseDifficultyDto | 'ALL'>('ALL');
  const exercisesQuery = useExercisesQuery({
    modality: modality === 'ALL' ? undefined : modality,
    difficulty: difficulty === 'ALL' ? undefined : difficulty,
  });
  const skillTracksQuery = useSkillTracksQuery();
  const exercises = exercisesQuery.data ?? [];
  const families = useMemo(() => [...new Set(exercises.map((exercise) => exercise.movementFamily))], [exercises]);

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Exercises</p>
          <h2 className="page-title">Library & skill tracks</h2>
        </div>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <SegmentedControl label="Modality" values={modalities} value={modality} onChange={setModality} />
          <SegmentedControl label="Difficulty" values={difficulties} value={difficulty} onChange={setDifficulty} />
        </div>
      </div>

      {exercisesQuery.isError ? (
        <ApiErrorCard title="Exercise library unavailable" message={exercisesQuery.error.message} actionHref="/today" />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <Card title="Catalog" action={<StatusPill label={`${exercises.length}`} tone="ready" />}>
            {exercisesQuery.isLoading ? (
              <p className="text-sm font-semibold text-[var(--muted)]">Loading exercises...</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                {exercises.map((exercise) => (
                  <ExerciseCatalogItemCard key={exercise.id} exercise={exercise} />
                ))}
              </div>
            )}
          </Card>

          <Card title="Skill tracks" action={<StatusPill label={`${skillTracksQuery.data?.length ?? 0}`} tone="review" />}>
            {skillTracksQuery.isLoading ? (
              <p className="text-sm font-semibold text-[var(--muted)]">Loading progressions...</p>
            ) : skillTracksQuery.isError ? (
              <p className="text-sm font-bold text-rose-700">{skillTracksQuery.error.message}</p>
            ) : (
              <div className="space-y-4">
                {(skillTracksQuery.data ?? []).map((track) => (
                  <section key={track.id} className="rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-4">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-black text-[var(--text)]">{track.name}</p>
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">{track.focus}</p>
                      </div>
                      <StatusPill label={`${track.progressions.length} steps`} tone="ready" />
                    </div>
                    <div className="mt-3 grid gap-2">
                      {track.progressions.map((exercise) => (
                        <div key={exercise.id} className="flex min-w-0 items-center gap-3 rounded-md bg-[var(--surface)] px-3 py-2 text-sm">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#101820] text-xs font-black text-white">
                            {exercise.skillProgressionOrder || 1}
                          </span>
                          <span className="min-w-0 break-words font-bold leading-5 text-[var(--text)]">{exercise.name}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {families.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {families.map((family) => (
            <span key={family} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-black uppercase tracking-[0.08em] text-[var(--text)]">
              {family}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExerciseCatalogItemCard({ exercise }: { exercise: ExerciseDto }) {
  return (
    <Link to={`/exercises/${exercise.id}`} className="workout-row items-start">
      <div className="min-w-0">
        <p className="break-words text-sm font-black leading-5 text-[var(--text)]">{exercise.name}</p>
        <p className="mt-1 break-words text-xs font-semibold leading-4 text-[var(--muted)]">{exercise.movementFamily} / {exercise.equipment}</p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-1">
        <StatusPill label={exercise.difficulty} tone="muted" />
        {exercise.loadCapable && <StatusPill label="Load" tone="review" />}
      </div>
    </Link>
  );
}

type SegmentedControlProps<T extends string> = {
  label: string;
  values: T[];
  value: T;
  onChange: (value: T) => void;
};

function SegmentedControl<T extends string>({ label, values, value, onChange }: SegmentedControlProps<T>) {
  return (
    <div className="min-w-0 max-w-full">
      <p className="sr-only">{label}</p>
      <div className="segmented-control">
        {values.map((item) => (
          <button
            key={item}
            className={item === value ? 'segmented-option segmented-option-active' : 'segmented-option'}
            type="button"
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}
