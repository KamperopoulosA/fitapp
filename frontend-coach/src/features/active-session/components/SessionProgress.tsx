import { Card } from '../../../shared/components/Card';

type SessionProgressProps = {
  loggedCount: number;
  totalSets: number;
  completedCount: number;
  failedCount: number;
  skippedCount: number;
};

export function SessionProgress({
  loggedCount,
  totalSets,
  completedCount,
  failedCount,
  skippedCount,
}: SessionProgressProps) {
  const progressPercent = totalSets > 0 ? Math.round((loggedCount / totalSets) * 100) : 0;

  return (
    <Card title="Session progress">
      <div className="h-3 overflow-hidden rounded-full bg-[var(--subtle)]">
        <div className="h-full bg-teal-700 transition-all" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
        <div className="rounded-md bg-[var(--subtle)] p-2">
          <p className="font-bold text-[var(--text)]">{loggedCount}</p>
          <p className="text-[var(--muted)]">Logged</p>
        </div>
        <div className="rounded-md bg-[var(--positive-bg)] p-2">
          <p className="font-bold text-[var(--text)]">{completedCount}</p>
          <p className="text-[var(--muted)]">Done</p>
        </div>
        <div className="rounded-md bg-amber-50 p-2">
          <p className="font-bold text-[var(--text)]">{failedCount}</p>
          <p className="text-[var(--muted)]">Failed</p>
        </div>
        <div className="rounded-md bg-[var(--subtle)] p-2">
          <p className="font-bold text-[var(--text)]">{skippedCount}</p>
          <p className="text-[var(--muted)]">Skipped</p>
        </div>
      </div>
    </Card>
  );
}
