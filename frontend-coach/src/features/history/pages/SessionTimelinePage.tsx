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
        <p className="text-sm text-slate-600">Getting every exercise block from this completed session.</p>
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
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Session timeline</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-950">{timeline.templateName}</h2>
        <p className="mt-1 text-sm text-slate-600">Every exercise block, what happened, and the target it produced.</p>
      </div>

      <div className="space-y-3">
        {timeline.blocks.map((block) => (
          <Card
            key={block.exerciseId}
            title={block.exerciseName}
            action={<StatusPill label={block.classification} tone={block.classification === 'FAILED' ? 'work' : 'ready'} />}
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-slate-50 p-3">
                <p className="text-sm text-slate-500">Previous target</p>
                <p className="font-bold text-slate-950">{block.plannedTarget}</p>
              </div>
              <div className="rounded-md bg-teal-50 p-3">
                <p className="text-sm text-slate-500">Completed</p>
                <p className="font-bold text-slate-950">{block.completedResult}</p>
              </div>
              <div className="rounded-md bg-[#fff8ec] p-3">
                <p className="text-sm text-slate-500">Next target</p>
                <p className="font-bold text-slate-950">{block.nextTargetText}</p>
              </div>
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">{block.progressionLever}</p>
            <p className="mt-2 text-sm text-slate-600">{block.explanation}</p>
            <details className="mt-3 rounded-md border border-slate-200 bg-white p-3">
              <summary className="cursor-pointer text-sm font-bold text-teal-800">Why this changed?</summary>
              <p className="mt-2 text-sm text-slate-600">{block.whyThisTarget}</p>
            </details>
          </Card>
        ))}
      </div>

      <Link
        to="/history"
        className="inline-flex rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800"
      >
        Back to History
      </Link>
    </div>
  );
}
