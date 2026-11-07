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
import { StrengthTargetDraft } from '../../strength/StrengthTargetDraft';
import { coachStatusLabel } from '../../coach/coachStatusCopy';

export function SessionSummaryPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const summaryQuery = useSessionSummaryQuery(sessionId);
  const coachInsightQuery = useSessionCoachInsightQuery(sessionId);

  if (!sessionId) {
    return (
      <Card title="Summary unavailable" action={<StatusPill label="Missing" tone="muted" />}>
        <p className="text-sm text-[var(--muted)]">Choose a session from History to view its summary.</p>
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
        <p className="text-sm text-[var(--muted)]">Getting the completed work and next target from the API.</p>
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
        <h1 className="page-title">{result.templateName}</h1>
        <p className="mt-2 text-base font-semibold text-[var(--muted)]">{result.completedBlock}</p>
      </div>

      {isPendingOfficialSync && (
        <section className="notice notice-info space-y-2" aria-labelledby="pending-summary-title">
          <h2 className="font-bold" id="pending-summary-title">Pending official sync</h2>
          <p className="text-sm">This workout is saved on this device. The next target below is a local preview until the workout syncs.</p>
          <Link className="secondary-button" to="/profile?tab=sync">Open Sync Center</Link>
        </section>
      )}
      <SessionTotalsCard result={result} />
      <NextTargetResultCard result={result.nextTarget} />
      {!isPendingOfficialSync && summaryQuery.data.nextTarget.exerciseTargets.some(t => t.prescription) && <StrengthTargetDraft target={summaryQuery.data.nextTarget} />}
      {coachInsightQuery.data && (
        <Card
          title={coachInsightQuery.data.headline}
          action={<StatusPill label={coachStatusLabel(coachInsightQuery.data.aiStatus)} tone={coachInsightQuery.data.aiStatus === 'GENERATED' ? 'ready' : 'review'} />}
        >
          <div className="space-y-4">
            {coachInsightQuery.data.aiStatus === 'PENDING' && (
              <p className="rounded-lg bg-[var(--info-bg)] px-4 py-3 text-sm font-bold text-[var(--info-text)]">
                Coach insight is generating in the background. Your deterministic target is ready now.
              </p>
            )}
            <p className="text-base font-bold leading-7 text-[var(--text)]">{coachInsightQuery.data.summary}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <SummaryList title="Cues" items={coachInsightQuery.data.coachingCues} empty="No extra cues yet." />
              <SummaryList title="Flags" items={coachInsightQuery.data.riskFlags} empty="No active flags." />
            </div>
          </div>
        </Card>
      )}
      <details><summary className="cursor-pointer font-semibold">Workout details and comparisons</summary><div className="mt-4 space-y-5">
      {result.exerciseTargets.length > 0 && (
        <Card title="Per-exercise next targets">
          <div className="grid gap-3 sm:grid-cols-2">
            {result.exerciseTargets.map((target) => (
              <div key={target.exerciseId ?? target.exerciseName} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-[var(--text)]">{target.exerciseName}</h3>
                  <StatusPill label={target.classification} tone={target.classification === 'FAILED' ? 'work' : 'ready'} />
                </div>
                <p className="mt-3 text-2xl font-black text-[var(--text)]">{target.target}</p>
                <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{target.progressionLever}</p>
                <p className="mt-2 text-sm text-[var(--muted)]">{target.explanation}</p>
                <details className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--subtle)] p-3">
                  <summary className="cursor-pointer text-sm font-bold text-[var(--accent)]">Why this target?</summary>
                  <p className="mt-2 text-sm text-[var(--muted)]">{target.whyThisTarget}</p>
                </details>
              </div>
            ))}
          </div>
        </Card>
      )}
      {(result.benchmarkResult || result.prLabels.length > 0) && (
        <Card title="Session marks" action={<StatusPill label="Recorded" tone="ready" />}>
          {result.benchmarkResult && (
            <div className="rounded-md bg-[var(--positive-bg)] p-3">
              <p className="text-sm font-bold text-[var(--accent)]">Benchmark</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{result.benchmarkResult.recoveryNote}</p>
            </div>
          )}
          {result.prLabels.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {result.prLabels.map((label) => (
                <span key={label} className="rounded-full bg-[var(--subtle)] px-3 py-1 text-xs font-bold text-[var(--text)]">
                  {label}
                </span>
              ))}
            </div>
          )}
        </Card>
      )}
      <SessionComparisonCard result={result} />
      <BlockSummaryList result={result} />
      <SetResultList result={result} />
      </div></details>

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
    <div className="rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-4">
      <p className="text-xs font-black uppercase text-[var(--muted)]">{title}</p>
      <ul className="mt-3 space-y-2 text-sm font-semibold text-[var(--text)]">
        {(items.length > 0 ? items : [empty]).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
