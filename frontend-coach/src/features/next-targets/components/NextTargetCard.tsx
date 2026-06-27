import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { NextTarget } from '../types';
import { decisionSourceLabel, decisionSourceMessage } from '../decisionSourceCopy';

type NextTargetCardProps = {
  target: NextTarget;
};

export function NextTargetCard({ target }: NextTargetCardProps) {
  return (
    <Card
      eyebrow="Next target"
      title={`${target.templateName}: ${target.exercise}`}
      action={<StatusPill label={`${target.classification} / ${target.decision}`} tone="review" />}
      className="border-[#0d1728]/10"
    >
      <div className="space-y-4">
        <div className="dark-card">
          <p className="section-kicker text-[#8ff2e8]">Next session target</p>
          <p className="mt-4 text-4xl font-black leading-tight text-white sm:text-5xl">{target.target}</p>
          <p className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] text-[#8ff2e8]">
            {decisionSourceLabel(target.decisionSource)}
          </p>
          <p className="mt-3 text-sm font-semibold leading-6 text-slate-200">
            {decisionSourceMessage(target.decisionSource)}
          </p>
        </div>
        {target.exerciseTargets.length > 0 && (
          <div className="grid gap-2">
            {target.exerciseTargets.map((item) => (
              <div key={item.exerciseName} className="exercise-row">
                <p className="font-bold text-[#141722]">{item.exerciseName}</p>
                <p className="font-black text-[#00796d]">{item.target}</p>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#e7fbf8] p-4">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#00796d]">Progression lever</p>
            <p className="mt-1 font-black text-[#141722]">{target.progressionLever}</p>
          </div>
          <div className="rounded-xl bg-[#fff8ec] p-4">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#8a5200]">Why</p>
            <p className="mt-1 font-black text-[#141722]">{target.reason}</p>
          </div>
        </div>
        <details className="rounded-xl border border-[#cbc6cd] bg-white p-4">
          <summary className="cursor-pointer text-sm font-black text-[#00796d]">Why this target?</summary>
          <p className="mt-2 text-sm text-slate-600">{target.whyThisTarget}</p>
        </details>
        {target.benchmarkCooldownDays && (
          <p className="rounded-md bg-amber-50 p-3 text-sm font-semibold text-amber-900">
            Benchmark session: avoid repeating this exact benchmark for {target.benchmarkCooldownDays} days.
          </p>
        )}
        {target.safetyNote && <p className="text-sm font-semibold text-rose-700">{target.safetyNote}</p>}
      </div>
    </Card>
  );
}
