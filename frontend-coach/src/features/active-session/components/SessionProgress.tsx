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
      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-teal-700 transition-all" style={{ width: `${progressPercent}%` }} />
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 text-center text-sm">
        <div className="rounded-md bg-slate-50 p-2">
          <p className="font-bold text-slate-950">{loggedCount}</p>
          <p className="text-slate-500">Logged</p>
        </div>
        <div className="rounded-md bg-teal-50 p-2">
          <p className="font-bold text-slate-950">{completedCount}</p>
          <p className="text-slate-500">Done</p>
        </div>
        <div className="rounded-md bg-amber-50 p-2">
          <p className="font-bold text-slate-950">{failedCount}</p>
          <p className="text-slate-500">Failed</p>
        </div>
        <div className="rounded-md bg-slate-100 p-2">
          <p className="font-bold text-slate-950">{skippedCount}</p>
          <p className="text-slate-500">Skipped</p>
        </div>
      </div>
    </Card>
  );
}
