import { Card } from '../../../shared/components/Card';
import type { SessionResult } from '../types';

type BlockSummaryListProps = {
  result: SessionResult;
};

export function BlockSummaryList({ result }: BlockSummaryListProps) {
  return (
    <Card title="Exercise summary">
      <div className="grid gap-3 sm:grid-cols-2">
        {result.blocks.map((block) => (
          <div key={block.id} className="rounded-md border border-slate-200 bg-[var(--surface)] p-3">
            <h3 className="font-bold text-[var(--text)]">{block.name}</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Planned {block.plannedSets} sets x {block.plannedValue} {block.plannedUnit}
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--text)]">
              Logged {block.loggedSets} sets, completed total {block.completedTotal} {block.plannedUnit}
            </p>
            <p className="mt-1 text-xs font-semibold text-[var(--muted)]">
              {block.completedSets} completed / {block.failedSets} failed / {block.skippedSets} skipped
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
