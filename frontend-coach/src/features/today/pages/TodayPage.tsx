import { Link } from 'react-router-dom';
import { mockLatestNextTarget } from '../../next-targets/api/mockNextTarget';
import { NextTargetCard } from '../../next-targets/components/NextTargetCard';
import { mockTemplates } from '../../templates/api/mockTemplates';
import { TemplateCard } from '../../templates/components/TemplateCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';

export function TodayPage() {
  const recommendedTemplate = mockTemplates.find((template) => template.name === 'Pull A') ?? mockTemplates[0];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card
          eyebrow="Today"
          title="Run the next planned session"
          action={<StatusPill label="Ready" tone="ready" />}
          className="min-h-full"
        >
          <div className="grid gap-4 md:grid-cols-[1fr_0.8fr]">
            <div>
              <p className="text-sm text-slate-600">
                Start from the recommended template, log each interval, then use the summary to produce the next exact
                target.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold text-slate-700">
                <span className="rounded-md bg-slate-100 px-3 py-2">Template</span>
                <span className="rounded-md bg-slate-100 px-3 py-2">Active session</span>
                <span className="rounded-md bg-slate-100 px-3 py-2">Summary</span>
                <span className="rounded-md bg-slate-100 px-3 py-2">Next target</span>
                <span className="rounded-md bg-slate-100 px-3 py-2">History</span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#fff8ec] p-4">
              <p className="text-sm font-semibold text-slate-600">Recommended template</p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{recommendedTemplate.name}</p>
              <p className="mt-2 text-sm text-slate-600">
                {recommendedTemplate.durationMinutes} minutes · {recommendedTemplate.intervalType}
              </p>
              <Link
                to="/templates"
                className="mt-4 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                View Templates
              </Link>
            </div>
          </div>
        </Card>
        <NextTargetCard target={mockLatestNextTarget} />
      </div>
      <div>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Session start</p>
            <h2 className="mt-1 text-xl font-bold text-slate-950">Template queued for today</h2>
          </div>
          <Link to="/templates" className="text-sm font-semibold text-teal-800 hover:text-teal-950">
            Change
          </Link>
        </div>
        <div className="max-w-xl">
          <TemplateCard template={recommendedTemplate} />
        </div>
      </div>
    </div>
  );
}

