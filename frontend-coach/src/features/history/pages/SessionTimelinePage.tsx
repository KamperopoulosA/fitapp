import { Link, useParams } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useSessionTimelineQuery } from '../hooks';

export function SessionTimelinePage() {
  const { sessionId } = useParams();
  const timelineQuery = useSessionTimelineQuery(sessionId);

  if (timelineQuery.isLoading) {
    return (
      <Card title="Loading session timeline" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm text-[var(--muted)]">Getting every exercise block from this completed session.</p>
      </Card>
    );
  }

  if (timelineQuery.isError || !timelineQuery.data) {
    return (
      <ApiErrorCard
        title="Timeline unavailable"
        message={timelineQuery.error?.message ?? 'Could not load the session timeline.'}
        actionHref="/history"
        actionLabel="Back to History"
      />
    );
  }

  const timeline = timelineQuery.data;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-semibold uppercase text-teal-700">Session timeline</p>
        <h2 className="mt-1 text-2xl font-bold text-[var(--text)]">{timeline.templateName}</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Every exercise block, what happened, and the target it produced.</p>
      </div>

      <div className="space-y-3">
        {timeline.blocks.map((block) => (
          <Card
            key={block.exerciseId}
            title={block.exerciseName}
            action={<StatusPill label={block.classification} tone={block.classification === 'FAILED' ? 'work' : 'ready'} />}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-[var(--subtle)] p-3">
                <p className="text-sm text-[var(--muted)]">Previous target</p>
                <p className="font-bold text-[var(--text)]">{block.plannedTarget}</p>
              </div>
              <div className="rounded-md bg-[var(--positive-bg)] p-3">
                <p className="text-sm text-[var(--muted)]">Completed</p>
                <p className="font-bold text-[var(--text)]">{block.completedResult}</p>
              </div>
              <div className="rounded-md bg-[var(--work-bg)] p-3">
                <p className="text-sm text-[var(--muted)]">Next target</p>
                <p className="font-bold text-[var(--text)]">{block.nextTargetText}</p>
              </div>
            </div>
            <p className="mt-3 text-sm font-bold text-[var(--text)]">{block.progressionLever}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">{block.explanation}</p>
            <details className="mt-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
              <summary className="cursor-pointer text-sm font-bold text-[var(--accent)]">Why this changed?</summary>
              <p className="mt-2 text-sm text-[var(--muted)]">{block.whyThisTarget}</p>
            </details>
          </Card>
        ))}
      </div>

      <Link
        to="/history"
        className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm font-bold text-[var(--text)]"
      >
        Back to History
      </Link>
    </div>
  );
}
