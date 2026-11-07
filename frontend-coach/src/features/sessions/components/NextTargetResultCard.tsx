import type { NextTargetResult } from '../types';
import { decisionSourceLabel, decisionSourceMessage } from '../../next-targets/decisionSourceCopy';

type NextTargetResultCardProps = {
  result: NextTargetResult;
};

export function NextTargetResultCard({ result }: NextTargetResultCardProps) {
  return (
    <section className="target-panel space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Next target</h2>
        <span className="status-pill status-review">{decisionSourceLabel(result.decisionSource)}</span>
      </div>
      <p className="text-2xl font-bold tabular-nums">{result.target}</p>
      <p className="text-sm font-semibold">{result.progressionLever}</p>
      <p className="text-sm">{result.explanation}</p>
      <div className="flex flex-wrap gap-2">
        <span className="status-pill">{result.classification}</span>
        <span className="status-pill">{result.decision}</span>
      </div>
      <p className="text-sm text-[var(--muted)]">{decisionSourceMessage(result.decisionSource)}</p>
      <details>
        <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-[var(--accent)]">Why this target?</summary>
        <p className="text-sm">{result.whyThisTarget}</p>
      </details>
      {result.benchmarkCooldownDays && <p className="warning-notice text-sm">
        Benchmark session: avoid repeating this exact benchmark for {result.benchmarkCooldownDays} days.
      </p>}
      {result.safetyNote && <p className="warning-notice text-sm">{result.safetyNote}</p>}
    </section>
  );
}
