import { Link } from 'react-router-dom';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useHistorySessionsQuery } from '../../history/hooks';
import { NextTargetCard } from '../../next-targets/components/NextTargetCard';
import { useLatestNextTargetQuery } from '../../next-targets/hooks';
import { TemplateCard } from '../../templates/components/TemplateCard';
import { useStartSessionMutation, useTemplatesQuery } from '../../templates/hooks';
import { unlockTimerAudio } from '../../active-session/utils/timerAudio';
import { useCoachInsightQuery } from '../../coach/hooks';
import { useProgressOverviewQuery } from '../../progress/hooks';

export function TodayPage() {
  const templatesQuery = useTemplatesQuery();
  const nextTargetQuery = useLatestNextTargetQuery();
  const historyQuery = useHistorySessionsQuery();
  const coachInsightQuery = useCoachInsightQuery();
  const progressOverviewQuery = useProgressOverviewQuery();
  const startSession = useStartSessionMutation();
  const templates = templatesQuery.data ?? [];
  const latestTarget = nextTargetQuery.data;
  const recommendedTemplate = templates.find((template) => template.name === latestTarget?.templateName)
    ?? templates.find((template) => template.name === 'Pull A')
    ?? templates[0];
  const lastSession = historyQuery.data?.[0];

  return (
    <div className="space-y-7">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Today</p>
          <h2 className="page-title">Coach Home</h2>
        </div>
        <StatusPill label={progressOverviewQuery.data?.recoveryFlag ?? 'Ready'} tone={progressOverviewQuery.data?.recoveryFlag === 'Watch recovery' ? 'review' : 'ready'} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {nextTargetQuery.isLoading ? (
          <Card title="Next target" action={<StatusPill label="Loading" tone="muted" />}>
            <p className="text-sm text-slate-600">Loading the latest progression target.</p>
          </Card>
        ) : nextTargetQuery.isError || !latestTarget ? (
          <Card title="Next target" action={<StatusPill label="Empty" tone="muted" />}>
            <p className="text-sm text-slate-600">Complete a session to generate the first next target.</p>
            <Link to="/routines" className="primary-button mt-4">
              Choose Routine
            </Link>
          </Card>
        ) : (
          <NextTargetCard target={nextTargetQuery.data} />
        )}
        <Card title="Start recommended session" action={<StatusPill label="Ready" tone="ready" />}>
          {recommendedTemplate ? (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#f8faf8] p-5">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#777984]">Recommended template</p>
                <p className="mt-2 text-4xl font-black text-[#111318]">{recommendedTemplate.name}</p>
                <p className="mt-3 text-sm font-semibold text-[#3f414a]">
                  {recommendedTemplate.durationMinutes} min / {recommendedTemplate.plannedSets} sets
                </p>
              </div>
              <button
                className="primary-button w-full"
                disabled={startSession.isPending}
                onClick={() => {
                  void unlockTimerAudio();
                  startSession.mutate(recommendedTemplate);
                }}
                type="button"
              >
                {startSession.isPending ? 'Starting...' : `Start ${recommendedTemplate.name}`}
              </button>
              <Link to="/routines" className="block text-center text-sm font-black uppercase tracking-[0.08em] text-[#0f8b7e]">
                Change template
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-600">No template is available yet.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card title={coachInsightQuery.data?.headline ?? 'Coach insight'} action={<StatusPill label={coachInsightQuery.data?.aiStatus ?? 'Loading'} tone="review" />}>
          {coachInsightQuery.isLoading ? (
            <p className="text-sm text-slate-600">Loading coach insight.</p>
          ) : coachInsightQuery.isError ? (
            <p className="text-sm font-bold text-rose-700">{coachInsightQuery.error.message}</p>
          ) : coachInsightQuery.data ? (
            <div className="space-y-3">
              <p className="text-base font-black leading-7 text-[#111318]">{coachInsightQuery.data.summary}</p>
              <p className="rounded-lg bg-[#e9f5f2] px-4 py-3 text-sm font-bold text-[#0c6f65]">
                {coachInsightQuery.data.nextTargetText}
              </p>
            </div>
          ) : null}
        </Card>
        <Card title="Last session result">
          {lastSession ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="metric-tile">
                <p className="text-sm text-slate-500">Template</p>
                <p className="font-bold text-slate-950">{lastSession.templateName}</p>
              </div>
              <div className="rounded-xl bg-[#e7fbf8] p-4">
                <p className="text-sm text-slate-500">Completed</p>
                <p className="font-bold text-slate-950">{lastSession.completedResult}</p>
              </div>
              <div className="rounded-xl bg-[#fff8ec] p-4">
                <p className="text-sm text-slate-500">Next</p>
                <p className="font-bold text-slate-950">{lastSession.nextTargetText}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">Finish your first session to see the last result here.</p>
          )}
        </Card>
        <Card title="Quick actions">
          <div className="grid gap-2 sm:grid-cols-4">
            <Link className="primary-button" to="/routines">
              Routines
            </Link>
            <Link className="secondary-button" to="/log">
              Log
            </Link>
            <Link className="secondary-button" to="/progress">
              Progress
            </Link>
            <Link className="secondary-button" to="/history">
              History
            </Link>
          </div>
        </Card>
      </div>

      {recommendedTemplate && <TemplateCard template={recommendedTemplate} />}
    </div>
  );
}
