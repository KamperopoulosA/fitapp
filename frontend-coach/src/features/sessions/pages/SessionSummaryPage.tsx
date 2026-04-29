import { Link, useLocation } from 'react-router-dom';
import type { SessionSummary } from '../../active-session/types';
import { NextTargetResultCard } from '../components/NextTargetResultCard';
import { SessionTotalsCard } from '../components/SessionTotalsCard';
import { SetResultList } from '../components/SetResultList';
import type { SessionResult } from '../types';
import { toSessionResult } from '../utils/sessionResult';

type SessionSummaryLocationState = {
  result?: SessionResult;
  summary?: SessionSummary;
};

export function SessionSummaryPage() {
  const location = useLocation();
  const state = location.state as SessionSummaryLocationState | null;
  const result = state?.result ?? toSessionResult(state?.summary);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Session summary</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">{result.templateName}</h2>
        <p className="mt-1 text-sm text-slate-600">{result.completedBlock}</p>
      </div>

      <NextTargetResultCard result={result.nextTarget} />
      <SessionTotalsCard result={result} />
      <SetResultList result={result} />

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/today"
          className="inline-flex justify-center rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
        >
          Return to Today
        </Link>
        <Link
          to="/history"
          className="inline-flex justify-center rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
        >
          View History
        </Link>
      </div>
    </div>
  );
}
