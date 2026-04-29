import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';

const historyFlow = ['Completed sessions', 'Planned vs completed', 'Target changes', 'Next target source'];

export function HistoryPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">History</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">Previous sessions will live here</h2>
      </div>
      <Card title="History placeholder" action={<StatusPill label="MVP shell" tone="muted" />}>
        <p className="max-w-2xl text-sm text-slate-600">
          Once sessions can be saved, this page should show only the records needed to understand progression:
          completed work, misses, and the next target that followed.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {historyFlow.map((item) => (
            <div key={item} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm font-semibold">
              {item}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

