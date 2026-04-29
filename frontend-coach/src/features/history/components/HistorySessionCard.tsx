import { useNavigate } from 'react-router-dom';
import type { HistorySession } from '../types';

type HistorySessionCardProps = {
  session: HistorySession;
};

const classificationClasses: Record<HistorySession['classification'], string> = {
  EASY: 'bg-teal-50 text-teal-900 ring-teal-200',
  NORMAL: 'bg-indigo-50 text-indigo-900 ring-indigo-200',
  HARD: 'bg-amber-50 text-amber-900 ring-amber-200',
  FAILED: 'bg-rose-50 text-rose-900 ring-rose-200',
};

export function HistorySessionCard({ session }: HistorySessionCardProps) {
  const navigate = useNavigate();

  return (
    <button
      className="w-full rounded-lg border border-slate-200 bg-white p-4 text-left shadow-soft transition hover:border-slate-300 hover:bg-slate-50"
      type="button"
      onClick={() => navigate('/sessions/summary', { state: { result: session.summary } })}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-500">{session.date}</p>
          <h3 className="mt-1 text-xl font-bold text-slate-950">{session.templateName}</h3>
          <p className="mt-1 text-sm font-medium text-slate-600">{session.mainExercise}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${classificationClasses[session.classification]}`}
        >
          {session.classification}
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-sm text-slate-500">Planned</p>
          <p className="font-bold text-slate-950">{session.plannedTarget}</p>
        </div>
        <div className="rounded-md bg-teal-50 p-3">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="font-bold text-slate-950">{session.completedResult}</p>
        </div>
        <div className="rounded-md bg-[#fff8ec] p-3">
          <p className="text-sm text-slate-500">Next</p>
          <p className="font-bold text-slate-950">{session.nextTargetText}</p>
        </div>
      </div>
      <p className="mt-4 text-sm font-bold text-teal-800">View Summary</p>
    </button>
  );
}

