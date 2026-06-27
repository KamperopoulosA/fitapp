import type { NextTargetResult } from '../types';
import { decisionSourceLabel, decisionSourceMessage } from '../../next-targets/decisionSourceCopy';

type NextTargetResultCardProps = {
  result: NextTargetResult;
};

const classificationClasses: Record<NextTargetResult['classification'], string> = {
  EASY: 'bg-teal-100 text-teal-900 ring-teal-200',
  NORMAL: 'bg-indigo-100 text-indigo-900 ring-indigo-200',
  HARD: 'bg-amber-100 text-amber-900 ring-amber-200',
  FAILED: 'bg-rose-100 text-rose-900 ring-rose-200',
  DELOAD: 'bg-rose-100 text-rose-900 ring-rose-200',
};

export function NextTargetResultCard({ result }: NextTargetResultCardProps) {
  return (
    <section className="dark-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="section-kicker text-[#8ff2e8]">Next target</p>
        <div className="flex flex-wrap justify-end gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${classificationClasses[result.classification]}`}
          >
            {result.classification}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-slate-100 ring-1 ring-white/20">
            {result.decision}
          </span>
          <span className="rounded-full bg-[#8ff2e8]/15 px-3 py-1 text-xs font-bold text-[#8ff2e8] ring-1 ring-[#8ff2e8]/30">
            {decisionSourceLabel(result.decisionSource)}
          </span>
        </div>
      </div>
      <p className="mt-6 text-sm font-black uppercase tracking-[0.12em] text-slate-300">Next time</p>
      <h3 className="mt-2 break-words text-4xl font-black text-white sm:text-5xl">{result.target}</h3>
      <div className="mt-6 rounded-xl border border-white/20 bg-white/10 p-4">
        <p className="text-sm font-black uppercase tracking-[0.12em] text-slate-300">Progression lever</p>
        <p className="mt-2 text-xl font-black">{result.progressionLever}</p>
      </div>
      <p className="mt-4 text-sm font-medium leading-6 text-slate-200">{result.explanation}</p>
      <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-sm font-semibold leading-6 text-slate-100">
        {decisionSourceMessage(result.decisionSource)}
      </p>
      <details className="mt-5 rounded-xl border border-white/10 bg-white/10 p-4">
        <summary className="cursor-pointer text-sm font-bold text-slate-100">Why this target?</summary>
        <p className="mt-2 text-sm leading-6 text-slate-200">{result.whyThisTarget}</p>
      </details>
      {result.benchmarkCooldownDays && (
        <p className="mt-3 rounded-md bg-amber-400/15 px-3 py-2 text-sm font-semibold text-amber-100">
          Benchmark session: avoid repeating this exact benchmark for {result.benchmarkCooldownDays} days.
        </p>
      )}
      {result.safetyNote && (
        <p className="mt-3 rounded-md bg-rose-400/15 px-3 py-2 text-sm font-semibold text-rose-100">
          {result.safetyNote}
        </p>
      )}
    </section>
  );
}
