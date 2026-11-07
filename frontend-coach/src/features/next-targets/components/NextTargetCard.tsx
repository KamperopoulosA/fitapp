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
    >
      <div className="space-y-4">
        <div className="border-s-2 border-[var(--accent)] ps-4">
          <p className="section-kicker text-[var(--accent)]">Next session target</p>
          <p className="mt-2 text-2xl font-bold leading-tight">{target.target}</p>
          <p className="mt-3 status-pill status-review">
            {decisionSourceLabel(target.decisionSource)}
          </p>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            {decisionSourceMessage(target.decisionSource)}
          </p>
        </div>
        {target.exerciseTargets.length > 0 && (
          <div className="grid gap-2">
            {target.exerciseTargets.map((item) => (
              <div key={item.exerciseName} className="exercise-row">
                <p className="font-bold text-[var(--text)]">{item.exerciseName}</p>
                <p className="font-black text-[var(--accent)]">{item.target}</p>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-[var(--positive-bg)] p-4">
            <p className="text-xs font-black uppercase text-[var(--accent)]">Progression lever</p>
            <p className="mt-1 font-black text-[var(--text)]">{target.progressionLever}</p>
          </div>
          <div className="rounded-lg bg-[var(--work-bg)] p-4">
            <p className="text-xs font-black uppercase text-[var(--work-text)]">Why</p>
            <p className="mt-1 font-black text-[var(--text)]">{target.reason}</p>
          </div>
        </div>
        <details className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <summary className="cursor-pointer text-sm font-black text-[var(--accent)]">Why this target?</summary>
          <p className="mt-2 text-sm text-[var(--muted)]">{target.whyThisTarget}</p>
        </details>
        {target.benchmarkCooldownDays && (
          <p className="warning-notice text-sm">
            Benchmark session: avoid repeating this exact benchmark for {target.benchmarkCooldownDays} days.
          </p>
        )}
        {target.safetyNote && <p className="warning-notice text-sm">{target.safetyNote}</p>}
      </div>
    </Card>
  );
}
