import type { NextTargetResult } from '../types';

type NextTargetResultCardProps = {
  result: NextTargetResult;
};

const classificationClasses: Record<NextTargetResult['classification'], string> = {
  EASY: 'bg-teal-100 text-teal-900 ring-teal-200',
  NORMAL: 'bg-indigo-100 text-indigo-900 ring-indigo-200',
  HARD: 'bg-amber-100 text-amber-900 ring-amber-200',
  FAILED: 'bg-rose-100 text-rose-900 ring-rose-200',
};

export function NextTargetResultCard({ result }: NextTargetResultCardProps) {
  return (
    <section className="rounded-lg bg-slate-950 p-5 text-white shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-300">Next target</p>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${classificationClasses[result.classification]}`}
        >
          {result.classification}
        </span>
      </div>
      <p className="mt-5 text-sm text-slate-300">Next time</p>
      <h3 className="mt-1 text-4xl font-black text-white sm:text-5xl">{result.target}</h3>
      <div className="mt-5 rounded-md bg-white/10 p-3">
        <p className="text-sm text-slate-300">Progression lever</p>
        <p className="mt-1 text-lg font-bold">{result.progressionLever}</p>
      </div>
      <p className="mt-4 text-sm font-medium leading-6 text-slate-200">{result.explanation}</p>
    </section>
  );
}

