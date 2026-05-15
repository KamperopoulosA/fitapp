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
    <article className="flex h-full flex-col rounded-2xl border border-[#cbc6cd] bg-white p-5 shadow-[0_12px_28px_rgba(18,20,30,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-2xl font-black tracking-tight text-[#141722]">{template.name}</h3>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#3f414a]">{template.focus}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="metric-tile">
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#777984]">Duration</p>
          <p className="mt-1 text-3xl font-black leading-none text-[#141722]">
            {template.durationMinutes}
            <span className="ml-1 text-sm font-bold">min</span>
          </p>
        </div>
        <div className="metric-tile">
          <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#777984]">Planned sets</p>
          <p className="mt-1 text-3xl font-black leading-none text-[#141722]">{totalSets}</p>
        </div>
      </div>
      {!compact && <div className="mt-3 rounded-xl bg-[#fff8ec] p-4 text-sm">
        <p className="text-[11px] font-black uppercase tracking-[0.12em] text-[#777984]">Planned sets/reps</p>
        <p className="mt-1 break-words font-black text-[#141722]">{plannedTargets}</p>
      </div>}
      <ul className="mt-4 space-y-3 text-sm text-[#3f414a]">
        {template.exercises.map((exercise) => (
          <li key={exercise.name} className="exercise-row">
            <div className="min-w-0">
              <span className="block truncate font-bold text-[#141722]">{exercise.name}</span>
              <p className="mt-1 text-xs font-medium text-[#656773]">
                {exercise.sets} sets - {exercise.interval}
              </p>
            </div>
            <span className="shrink-0 font-black uppercase text-[#141722]">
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
