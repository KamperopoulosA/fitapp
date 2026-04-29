import { Link, useLocation } from 'react-router-dom';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { SessionSummary } from '../../active-session/types';
import { mockLatestNextTarget } from '../../next-targets/api/mockNextTarget';
import { NextTargetCard } from '../../next-targets/components/NextTargetCard';

type SessionSummaryLocationState = {
  summary?: SessionSummary;
};

const mockSummary: SessionSummary = {
  templateId: 'mock',
  templateName: 'Session',
  intervalType: 'EMOM',
  totalPlannedSets: 0,
  logs: [],
  finishedAt: new Date().toISOString(),
};

export function SessionSummaryPage() {
  const location = useLocation();
  const state = location.state as SessionSummaryLocationState | null;
  const summary = state?.summary ?? mockSummary;
  const completedCount = summary.logs.filter((log) => log.status === 'completed').length;
  const failedCount = summary.logs.filter((log) => log.status === 'failed').length;
  const skippedCount = summary.logs.filter((log) => log.status === 'skipped').length;
  const totalCompleted = summary.logs.reduce((sum, log) => sum + log.completedValue, 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Session summary</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">{summary.templateName}</h2>
      </div>
      <Card title="Mock summary" action={<StatusPill label={summary.intervalType} tone="review" />}>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-md bg-slate-50 p-3">
            <p className="text-sm text-slate-500">Planned</p>
            <p className="text-2xl font-bold text-slate-950">{summary.totalPlannedSets}</p>
          </div>
          <div className="rounded-md bg-teal-50 p-3">
            <p className="text-sm text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-slate-950">{completedCount}</p>
          </div>
          <div className="rounded-md bg-amber-50 p-3">
            <p className="text-sm text-slate-500">Failed</p>
            <p className="text-2xl font-bold text-slate-950">{failedCount}</p>
          </div>
          <div className="rounded-md bg-slate-100 p-3">
            <p className="text-sm text-slate-500">Skipped</p>
            <p className="text-2xl font-bold text-slate-950">{skippedCount}</p>
          </div>
        </div>
        <div className="mt-4 rounded-md bg-[#fff8ec] p-3">
          <p className="text-sm text-slate-500">Total logged value</p>
          <p className="text-xl font-bold text-slate-950">{totalCompleted}</p>
        </div>
      </Card>
      <NextTargetCard target={mockLatestNextTarget} />
      <Card title="History">
        <Link
          to="/history"
          className="inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          View History
        </Link>
      </Card>
    </div>
  );
}
