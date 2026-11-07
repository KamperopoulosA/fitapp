import { Link, useParams } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useExerciseProgressQuery } from '../../progress/hooks';
import { useExerciseQuery } from '../hooks';

export function ExerciseDetailPage() {
  const { exerciseId } = useParams();
  const exerciseQuery = useExerciseQuery(exerciseId);
  const progressQuery = useExerciseProgressQuery(exerciseId);

  if (exerciseQuery.isLoading) {
    return (
      <Card title="Loading exercise" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm font-semibold text-[var(--muted)]">Loading library details.</p>
      </Card>
    );
  }

  if (exerciseQuery.isError || !exerciseQuery.data) {
    return <ApiErrorCard title="Exercise unavailable" message={exerciseQuery.error?.message ?? 'Exercise not found.'} actionHref="/exercises" actionLabel="Back to Exercises" />;
  }

  const exercise = exerciseQuery.data;

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div className="min-w-0">
          <p className="section-kicker">Exercise</p>
          <h2 className="page-title break-words">{exercise.name}</h2>
          <p className="mt-2 break-words text-sm font-semibold leading-6 text-[var(--muted)]">
            {exercise.movementFamily} / {exercise.equipment}
          </p>
        </div>
        <StatusPill label={exercise.difficulty} tone="muted" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <Card title="How to use it" action={<StatusPill label={exercise.modality} tone="review" />}>
          <div className="space-y-4">
            <p className="rounded-lg bg-[var(--canvas)] px-4 py-3 text-sm font-bold leading-6 text-[var(--text)]">
              {exercise.instructions || 'No instructions are available yet.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {exercise.muscles.map((muscle) => (
                <span key={muscle} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-black uppercase tracking-[0.08em] text-[var(--text)]">
                  {muscle}
                </span>
              ))}
              {exercise.bodyweightCapable && <StatusPill label="Bodyweight" tone="ready" />}
              {exercise.loadCapable && <StatusPill label="Loadable" tone="review" />}
            </div>
          </div>
        </Card>

        <Card title="Progress signal" action={<StatusPill label={progressQuery.data?.trendText ?? 'History'} tone="ready" />}>
          {progressQuery.isLoading ? (
            <p className="text-sm font-semibold text-[var(--muted)]">Loading exercise history...</p>
          ) : progressQuery.isError ? (
            <p className="text-sm font-bold text-rose-700">{progressQuery.error.message}</p>
          ) : progressQuery.data ? (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
              <Metric label="Latest" value={progressQuery.data.latestSessionReps} />
              <Metric label="Best" value={progressQuery.data.bestSessionReps} />
              <Metric label="Total" value={progressQuery.data.totalCompletedReps} />
              <p className="sm:col-span-3 lg:col-span-1 2xl:col-span-3 rounded-lg bg-[var(--canvas)] px-4 py-3 text-sm font-bold leading-6 text-[var(--text)]">
                {progressQuery.data.latestTargetText}
              </p>
            </div>
          ) : null}
        </Card>
      </div>

      {exercise.skillTrackId && (
        <Card title={exercise.skillTrackName ?? 'Skill track'} action={<StatusPill label={`Step ${exercise.skillProgressionOrder || 1}`} tone="ready" />}>
          <p className="text-sm font-semibold leading-6 text-[var(--text)]">
            This movement participates in the {exercise.skillTrackName} progression track. Use the order as a guide for variation difficulty.
          </p>
        </Card>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Link className="primary-button" to="/routines">Find Routines</Link>
        <Link className="secondary-button" to="/exercises">Back to Exercises</Link>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-[var(--canvas)] p-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-2xl font-black tabular-nums text-[var(--text)]">{value}</p>
    </div>
  );
}
