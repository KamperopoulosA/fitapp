import { Link, useSearchParams } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { NextTargetResultCard } from '../components/NextTargetResultCard';
import { BlockSummaryList } from '../components/BlockSummaryList';
import { SessionComparisonCard } from '../components/SessionComparisonCard';
import { SessionTotalsCard } from '../components/SessionTotalsCard';
import { SetResultList } from '../components/SetResultList';
import { useSessionSummaryQuery } from '../hooks';
import { toSessionResult } from '../mappers';
import { useSessionCoachInsightQuery } from '../../coach/hooks';

export function SessionSummaryPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const summaryQuery = useSessionSummaryQuery(sessionId);
  const coachInsightQuery = useSessionCoachInsightQuery(sessionId);

  if (!sessionId) {
    return (
      <Card title="Summary unavailable" action={<StatusPill label="Missing" tone="muted" />}>
        <p className="text-sm text-slate-600">Choose a session from History to view its summary.</p>
        <Link
          to="/history"
          className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          View History
        </Link>
      </Card>
    );
  }

  if (summaryQuery.isLoading) {
    return (
      <Card title="Loading summary" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm text-slate-600">Getting the completed work and next target from the API.</p>
      </Card>
    );
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return (
      <ApiErrorCard
        title="Summary unavailable"
        message={summaryQuery.error?.message ?? 'The session summary could not be loaded.'}
        actionHref="/history"
        actionLabel="View History"
      />
    );
  }

  const result = toSessionResult(summaryQuery.data);
  const isPendingOfficialSync = result.nextTarget.progressionLever === 'Pending official sync';

  return (
    <div className="space-y-6">
      <div>
        <p className="section-kicker">Session summary</p>
        <h2 className="mt-3 text-3xl font-black tracking-tight text-[#141722] sm:text-5xl">{result.templateName}</h2>
        <p className="mt-2 text-base font-semibold text-[#3f414a]">{result.completedBlock}</p>
      </div>

      <NextTargetResultCard result={result.nextTarget} />
      {isPendingOfficialSync && (
        <Card title="Pending official sync" action={<StatusPill label="Queued" tone="review" />}>
          <p className="text-sm font-semibold leading-6 text-[#30323b]">
            This is a local deterministic preview. Keep the queued workout on this device; when the connection returns,
            Sync Center will upload it and the backend will replace this with the official ProgressionEngine and AI-enhanced target.
          </p>
        </Card>
      )}
      {coachInsightQuery.data && (
        <Card
          title={coachInsightQuery.data.headline}
          action={<StatusPill label={coachInsightQuery.data.aiStatus} tone={coachInsightQuery.data.aiStatus === 'GENERATED' ? 'ready' : 'review'} />}
        >
          <div className="space-y-4">
            {coachInsightQuery.data.aiStatus === 'PENDING' && (
              <p className="rounded-lg bg-[#eef0ff] px-4 py-3 text-sm font-bold text-[#303a8f]">
                Coach insight is generating in the background. Your deterministic target is ready now.
              </p>
            )}
            <p className="text-base font-bold leading-7 text-[#30323b]">{coachInsightQuery.data.summary}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <SummaryList title="Cues" items={coachInsightQuery.data.coachingCues} empty="No extra cues yet." />
              <SummaryList title="Flags" items={coachInsightQuery.data.riskFlags} empty="No active flags." />
            </div>
          </div>
        </Card>
      )}
      {result.exerciseTargets.length > 0 && (
        <Card title="Per-exercise next targets">
          <div className="grid gap-3 sm:grid-cols-2">
            {result.exerciseTargets.map((target) => (
              <div key={target.exerciseId ?? target.exerciseName} className="rounded-2xl border border-[#cbc6cd] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-slate-950">{target.exerciseName}</h3>
                  <StatusPill label={target.classification} tone={target.classification === 'FAILED' ? 'work' : 'ready'} />
                </div>
                <p className="mt-3 text-2xl font-black text-[#141722]">{target.target}</p>
                <p className="mt-2 text-sm font-semibold text-slate-700">{target.progressionLever}</p>
                <p className="mt-2 text-sm text-slate-600">{target.explanation}</p>
                <details className="mt-3 rounded-xl border border-[#cbc6cd] bg-[#f4f2f4] p-3">
                  <summary className="cursor-pointer text-sm font-bold text-teal-800">Why this target?</summary>
                  <p className="mt-2 text-sm text-slate-600">{target.whyThisTarget}</p>
                </details>
              </div>
            ))}
          </div>
        </Card>
      )}
      {(result.benchmarkResult || result.prLabels.length > 0) && (
        <Card title="Session marks" action={<StatusPill label="Recorded" tone="ready" />}>
          {result.benchmarkResult && (
            <div className="rounded-md bg-teal-50 p-3">
              <p className="text-sm font-bold text-teal-900">Benchmark</p>
              <p className="mt-1 text-sm text-slate-700">{result.benchmarkResult.recoveryNote}</p>
            </div>
          )}
          {result.prLabels.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {result.prLabels.map((label) => (
                <span key={label} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
                  {label}
                </span>
              ))}
            </div>
          )}
        </Card>
      )}
      <SessionComparisonCard result={result} />
      <BlockSummaryList result={result} />
      <SessionTotalsCard result={result} />
      <SetResultList result={result} />

      <div className="grid gap-2 sm:grid-cols-2">
        <Link
          to="/today"
          className="primary-button"
        >
          Return to Today
        </Link>
        <Link
          to="/history"
          className="secondary-button"
        >
          View History
        </Link>
      </div>
    </div>
  );
}

function SummaryList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="rounded-lg border border-[#d9dde2] bg-[#f8faf8] p-4">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#58716c]">{title}</p>
      <ul className="mt-3 space-y-2 text-sm font-semibold text-[#30323b]">
        {(items.length > 0 ? items : [empty]).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
