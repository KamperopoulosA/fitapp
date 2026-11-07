import { Card } from '../../../shared/components/Card';
import type { SessionResult } from '../types';

type SessionComparisonCardProps = {
  result: SessionResult;
};

export function SessionComparisonCard({ result }: SessionComparisonCardProps) {
  return (
    <Card title="Session result">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md bg-[var(--subtle)] p-3">
          <p className="text-sm text-[var(--muted)]">Previous target</p>
          <p className="mt-1 text-lg font-bold text-[var(--text)]">{result.plannedTarget}</p>
        </div>
        <div className="rounded-md bg-[var(--positive-bg)] p-3">
          <p className="text-sm text-[var(--muted)]">You completed</p>
          <p className="mt-1 text-lg font-bold text-[var(--text)]">{result.completedResult}</p>
        </div>
        <div className="rounded-md bg-[var(--work-bg)] p-3">
          <p className="text-sm text-[var(--muted)]">Next target</p>
          <p className="mt-1 text-lg font-bold text-[var(--text)]">{result.nextTarget.target}</p>
        </div>
      </div>
    </Card>
  );
}
