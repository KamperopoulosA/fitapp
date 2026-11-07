import { Link } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { useActiveSessionQuery } from '../../active-session/hooks';
import { useTemplatesQuery } from '../../templates/hooks';

export function LogPage() {
  const activeSessionQuery = useActiveSessionQuery(true);
  const templatesQuery = useTemplatesQuery();
  const activeSession = activeSessionQuery.data;
  const templates = templatesQuery.data ?? [];

  if (activeSessionQuery.isError && !templatesQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <p className="section-kicker">Log</p>
          <h2 className="page-title">Workout logger</h2>
        </div>
        <Card title="No active session" action={<StatusPill label="Ready" tone="ready" />}>
          <p className="text-sm font-semibold text-[var(--muted)]">Start a routine and this tab becomes the fast logging surface.</p>
          <Link className="primary-button mt-4 w-full" to="/routines">Choose Routine</Link>
        </Card>
        {templates.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {templates.slice(0, 3).map((template) => (
              <Link key={template.id} className="workout-row" to="/routines">
                <span className="font-black text-[var(--text)]">{template.name}</span>
                <span className="text-xs font-bold text-[var(--muted)]">{template.durationMinutes}m</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeSessionQuery.isLoading) {
    return (
      <Card title="Restoring logger" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm font-semibold text-[var(--muted)]">Checking for an active session.</p>
      </Card>
    );
  }

  if (!activeSession) {
    return <ApiErrorCard title="No active session" message="Choose a routine before opening the logger." actionHref="/routines" actionLabel="Choose Routine" />;
  }

  return (
    <div className="space-y-6">
      <div className="toolbar-band">
        <div>
          <p className="section-kicker">Log</p>
          <h2 className="page-title">{activeSession.templateName}</h2>
        </div>
        <StatusPill label="Active" tone="work" />
      </div>
      <Card title="Resume active session" action={<StatusPill label={`${activeSession.setLogs.length}/${activeSession.plannedSets.length}`} tone="ready" />}>
        <p className="text-sm font-semibold text-[var(--muted)]">Your set logs, timer, RPE and offline queue continue from the active session screen.</p>
        <Link className="primary-button mt-4 w-full" to={`/sessions/new?sessionId=${activeSession.id}`}>Open Logger</Link>
      </Card>
    </div>
  );
}
