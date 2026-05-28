import type { WorkoutTemplate } from '../types';
import { useStartSessionMutation } from '../hooks';
import { unlockTimerAudio } from '../../active-session/utils/timerAudio';

type TemplateCardProps = {
  template: WorkoutTemplate;
  compact?: boolean;
};

export function TemplateCard({ template, compact = false }: TemplateCardProps) {
  const startSession = useStartSessionMutation();
  const totalSets = template.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const plannedTargets = template.exercises
    .map((exercise) => `${exercise.sets}x${exercise.target.value} ${exercise.target.unit}`)
    .join(' / ');

  return (
    <article className="flex h-full flex-col rounded-lg border border-[#d9dde2] bg-white p-5 shadow-[0_10px_24px_rgba(17,19,24,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#0f8b7e]">{template.routineFolder ?? 'Strength'} / {template.level ?? 'INTERMEDIATE'}</p>
          <h3 className="mt-2 text-2xl font-black tracking-normal text-[#111318]">{template.name}</h3>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#4d5358]">{template.focus}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="metric-tile">
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#58716c]">Duration</p>
          <p className="mt-1 text-3xl font-black leading-none text-[#111318]">
            {template.durationMinutes}
            <span className="ml-1 text-sm font-bold">min</span>
          </p>
        </div>
        <div className="metric-tile">
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#58716c]">Planned sets</p>
          <p className="mt-1 text-3xl font-black leading-none text-[#111318]">{totalSets}</p>
        </div>
      </div>
      {!compact && <div className="mt-3 rounded-lg bg-[#f8faf8] p-4 text-sm">
        <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#58716c]">Planned sets/reps</p>
        <p className="mt-1 break-words font-black text-[#111318]">{plannedTargets}</p>
      </div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {(template.tags ?? []).slice(0, 3).map((tag) => (
          <span key={tag} className="rounded-full bg-[#e9f5f2] px-3 py-1 text-[11px] font-black uppercase tracking-[0.08em] text-[#0c6f65]">{tag}</span>
        ))}
      </div>
      <ul className="mt-4 space-y-3 text-sm text-[#4d5358]">
        {template.exercises.map((exercise) => (
          <li key={exercise.name} className="exercise-row">
            <div className="min-w-0">
              <span className="block truncate font-bold text-[#111318]">{exercise.name}</span>
              <p className="mt-1 text-xs font-medium text-[#686a73]">
                {exercise.sets} sets - {exercise.interval}
              </p>
            </div>
            <span className="shrink-0 font-black uppercase text-[#111318]">
              {exercise.target.value} {exercise.target.unit}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={startSession.isPending}
        onClick={() => {
          void unlockTimerAudio();
          startSession.mutate(template);
        }}
        className="primary-button mt-5 w-full"
      >
        {startSession.isPending ? 'Starting...' : 'Start Session'}
      </button>
      {startSession.isError && (
        <p className="mt-2 text-sm font-semibold text-rose-700">
          {startSession.error.message}
        </p>
      )}
    </article>
  );
}
