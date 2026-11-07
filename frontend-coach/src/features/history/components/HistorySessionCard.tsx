import { useNavigate } from 'react-router-dom';
import type { HistorySession } from '../types';

type HistorySessionCardProps = {
  session: HistorySession;
};

const classificationClasses: Record<HistorySession['classification'], string> = {
  EASY: 'bg-[var(--positive-bg)] text-[var(--accent)] ring-teal-200',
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
      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-[0_12px_28px_rgba(18,20,30,0.06)] transition hover:border-[#a9a2ad]"
      type="button"
      onClick={() => navigate(`/sessions/summary?sessionId=${session.id}`)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase text-[var(--muted)]">{session.date}</p>
          <h3 className="mt-2 text-2xl font-black text-[var(--text)]">{session.templateName}</h3>
          <p className="mt-1 text-sm font-semibold text-[var(--muted)]">{session.mainExercise}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${classificationClasses[session.classification]}`}
        >
          {session.classification}
        </span>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="rounded-lg bg-[var(--subtle)] p-4">
          <p className="text-sm text-[var(--muted)]">Planned</p>
          <p className="break-words font-bold text-[var(--text)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
            {session.plannedTarget}
          </p>
        </div>
        <div className="rounded-lg bg-[var(--positive-bg)] p-4">
          <p className="text-sm text-[var(--muted)]">Completed</p>
          <p className="break-words font-bold text-[var(--text)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:5] overflow-hidden">
            {session.completedResult}
          </p>
        </div>
        <div className="rounded-lg bg-[var(--work-bg)] p-4">
          <p className="text-sm text-[var(--muted)]">Next</p>
          <p className="break-words font-bold text-[var(--text)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
            {session.nextTargetText}
          </p>
        </div>
      </div>
      {(benchmarkRecorded || prLabels.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {benchmarkRecorded && (
            <span className="rounded-full bg-[var(--positive-bg)] px-3 py-1 text-xs font-bold text-[var(--accent)] ring-1 ring-teal-200">
              Benchmark
            </span>
          )}
          {prLabels.map((label) => (
            <span key={label} className="rounded-full bg-[var(--subtle)] px-3 py-1 text-xs font-bold text-[var(--text)]">
              {label}
            </span>
          ))}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3 text-sm font-bold">
        <span className="rounded-lg bg-[var(--positive-bg)] px-3 py-2 text-[var(--accent)]">View Summary</span>
        <span
          className="rounded-lg bg-[#f2eff1] px-3 py-2 text-[var(--muted)]"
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
