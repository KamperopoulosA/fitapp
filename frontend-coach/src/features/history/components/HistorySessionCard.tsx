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
  DELOAD: 'bg-rose-50 text-rose-900 ring-rose-200',
};

export function HistorySessionCard({ session }: HistorySessionCardProps) {
  const navigate = useNavigate();
  const prLabels = session.prLabels ?? [];
  const benchmarkRecorded = session.benchmarkRecorded ?? false;

  return (
    <button
      className="w-full rounded-2xl border border-[#cbc6cd] bg-white p-5 text-left shadow-[0_12px_28px_rgba(18,20,30,0.06)] transition hover:border-[#a9a2ad]"
      type="button"
      onClick={() => navigate(`/sessions/summary?sessionId=${session.id}`)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#777984]">{session.date}</p>
          <h3 className="mt-2 text-2xl font-black text-[#141722]">{session.templateName}</h3>
          <p className="mt-1 text-sm font-semibold text-[#3f414a]">{session.mainExercise}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${classificationClasses[session.classification]}`}
        >
          {session.classification}
        </span>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="rounded-xl bg-[#f4f2f4] p-4">
          <p className="text-sm text-slate-500">Planned</p>
          <p className="break-words font-bold text-slate-950 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
            {session.plannedTarget}
          </p>
        </div>
        <div className="rounded-xl bg-[#e7fbf8] p-4">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="break-words font-bold text-slate-950 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:5] overflow-hidden">
            {session.completedResult}
          </p>
        </div>
        <div className="rounded-xl bg-[#fff8ec] p-4">
          <p className="text-sm text-slate-500">Next</p>
          <p className="break-words font-bold text-slate-950 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
            {session.nextTargetText}
          </p>
        </div>
      </div>
      {(benchmarkRecorded || prLabels.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {benchmarkRecorded && (
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-900 ring-1 ring-teal-200">
              Benchmark
            </span>
          )}
          {prLabels.map((label) => (
            <span key={label} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
              {label}
            </span>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3 text-sm font-bold">
        <span className="rounded-xl bg-[#e7fbf8] px-3 py-2 text-[#00796d]">View Summary</span>
        <span
          className="rounded-xl bg-[#f2eff1] px-3 py-2 text-[#3f414a]"
          onClick={(event) => {
            event.stopPropagation();
            navigate(`/history/sessions/${session.id}/timeline`);
          }}
        >
          Session Timeline
        </span>
      </div>
    </button>
  );
}
