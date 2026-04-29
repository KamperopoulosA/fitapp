import { Link } from 'react-router-dom';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { WorkoutTemplate } from '../types';

type TemplateCardProps = {
  template: WorkoutTemplate;
};

export function TemplateCard({ template }: TemplateCardProps) {
  const totalSets = template.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const plannedTargets = template.exercises
    .map((exercise) => `${exercise.sets}x${exercise.target.value} ${exercise.target.unit}`)
    .join(' / ');

  return (
    <article className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-700">{template.category}</p>
          <h3 className="mt-1 text-xl font-bold text-slate-950">{template.name}</h3>
          <p className="mt-1 text-sm font-medium text-slate-600">{template.focus}</p>
        </div>
        <StatusPill label={template.intervalType} tone="ready" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-slate-500">Estimated duration</p>
          <p className="font-bold text-slate-950">{template.durationMinutes} min</p>
        </div>
        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-slate-500">Planned sets</p>
          <p className="font-bold text-slate-950">{totalSets}</p>
        </div>
      </div>
      <div className="mt-3 rounded-md bg-[#fff8ec] p-3 text-sm">
        <p className="text-slate-500">Planned sets/reps</p>
        <p className="mt-1 font-semibold text-slate-950">{plannedTargets}</p>
      </div>
      <ul className="mt-4 space-y-3 text-sm text-slate-700">
        {template.exercises.map((exercise) => (
          <li key={exercise.name} className="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-slate-950">{exercise.name}</span>
              <span>
                {exercise.target.value} {exercise.target.unit}
              </span>
            </div>
            <p className="mt-1 text-slate-500">
              {exercise.sets} sets - {exercise.interval}
            </p>
          </li>
        ))}
      </ul>
      <Link
        to={`/sessions/new?templateId=${template.id}`}
        className="mt-5 inline-flex w-full justify-center rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        Start Session
      </Link>
    </article>
  );
}
