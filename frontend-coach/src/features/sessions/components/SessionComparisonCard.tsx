import { Card } from '../../../shared/components/Card';
import type { SessionResult } from '../types';

type SessionComparisonCardProps = {
  result: SessionResult;
};

export function SessionComparisonCard({ result }: SessionComparisonCardProps) {
  return (
    <Card title="Session result">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-sm text-slate-500">Previous target</p>
          <p className="mt-1 text-lg font-bold text-slate-950">{result.plannedTarget}</p>
        </div>
        <div className="rounded-md bg-teal-50 p-3">
          <p className="text-sm text-slate-500">You completed</p>
          <p className="mt-1 text-lg font-bold text-slate-950">{result.completedResult}</p>
        </div>
        <div className="rounded-md bg-[#fff8ec] p-3">
          <p className="text-sm text-slate-500">Next target</p>
          <p className="mt-1 text-lg font-bold text-slate-950">{result.nextTarget.target}</p>
        </div>
      </div>
    </Card>
  );
}
