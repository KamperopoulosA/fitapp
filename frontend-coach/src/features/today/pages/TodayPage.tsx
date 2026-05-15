import { Link } from 'react-router-dom';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useHistorySessionsQuery } from '../../history/hooks';
import { NextTargetCard } from '../../next-targets/components/NextTargetCard';
import { useLatestNextTargetQuery } from '../../next-targets/hooks';
import { TemplateCard } from '../../templates/components/TemplateCard';
import { useStartSessionMutation, useTemplatesQuery } from '../../templates/hooks';
import { unlockTimerAudio } from '../../active-session/utils/timerAudio';

export function TodayPage() {
  const templatesQuery = useTemplatesQuery();
  const nextTargetQuery = useLatestNextTargetQuery();
  const historyQuery = useHistorySessionsQuery();
  const startSession = useStartSessionMutation();
  const templates = templatesQuery.data ?? [];
  const latestTarget = nextTargetQuery.data;
  const recommendedTemplate = templates.find((template) => template.name === latestTarget?.templateName)
    ?? templates.find((template) => template.name === 'Pull A')
    ?? templates[0];
  const lastSession = historyQuery.data?.[0];

  return (
    <div className="space-y-7">
      <div>
        <p className="section-kicker">Today</p>
        <h2 className="mt-3 text-3xl font-black tracking-tight text-[#141722] sm:text-5xl">Coach Home</h2>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        {nextTargetQuery.isLoading ? (
          <Card title="Next target" action={<StatusPill label="Loading" tone="muted" />}>
            <p className="text-sm text-slate-600">Loading the latest progression target.</p>
          </Card>
        ) : nextTargetQuery.isError || !latestTarget ? (
          <Card title="Next target" action={<StatusPill label="Empty" tone="muted" />}>
            <p className="text-sm text-slate-600">Complete a session to generate the first next target.</p>
            <Link to="/templates" className="primary-button mt-4">
              Choose Template
            </Link>
          </Card>
        ) : (
          <NextTargetCard target={nextTargetQuery.data} />
        )}
        <Card title="Start recommended session" action={<StatusPill label="Ready" tone="ready" />}>
          {recommendedTemplate ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#fff8ec] p-5">
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#777984]">Recommended template</p>
                <p className="mt-2 text-4xl font-black text-[#141722]">{recommendedTemplate.name}</p>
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
              <Link to="/templates" className="block text-center text-sm font-black uppercase tracking-[0.08em] text-[#00796d]">
                Change template
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-600">No template is available yet.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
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
          <div className="grid gap-2 sm:grid-cols-3">
            <Link className="primary-button" to="/templates">
              Templates
            </Link>
            <Link className="secondary-button" to="/history">
              History
            </Link>
            <Link className="secondary-button" to="/sessions/new">
              Active Session
            </Link>
          </div>
        </Card>
      </div>

      {recommendedTemplate && <TemplateCard template={recommendedTemplate} />}
    </div>
  );
}
