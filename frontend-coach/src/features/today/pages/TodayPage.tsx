import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { useTemplatesQuery, useStartSessionMutation } from '../../templates/hooks';
import { useLatestNextTargetQuery } from '../../next-targets/hooks';
import { useActiveSessionQuery } from '../../active-session/hooks';
import { listOfflineSessions } from '../../../shared/offline/offlineSessions';
import { dateInZone, getDashboard, getSchedule, getSettings } from '../../strength/workspaceApi';
import { listCachedSessions } from '../../../shared/offline/offlineDb';
import { startStrengthSession } from '../../strength/api';
import { NetworkError } from '../../../shared/offline/workoutQueue';

export function TodayPage() {
  const templates = useTemplatesQuery(); const target = useLatestNextTargetQuery(); const active = useActiveSessionQuery(true);
  const dashboard = useQuery({ queryKey: ['training-dashboard'], queryFn: getDashboard });
  const settings = useQuery({ queryKey: ['training-settings'], queryFn: getSettings });
  const cached = useQuery({ queryKey: ['local-active-sessions'], queryFn: listCachedSessions });
  const date = dateInZone(settings.data?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
  const schedule = useQuery({ queryKey: ['schedule-today', date], queryFn: () => getSchedule(date, date), enabled: !!settings.data });
  const timedStart = useStartSessionMutation(); const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const snapshots = new Map(listOfflineSessions().map(session => [session.id, session]));
  for (const session of cached.data ?? []) snapshots.set(session.id, session);
  const localActive = [...snapshots.values()].find(session =>
    session.status === 'ACTIVE' && (session.id.startsWith('local-') || active.error instanceof NetworkError));
  const serverActive = !active.isError && active.data?.status === 'ACTIVE'
    && !['COMPLETED', 'CANCELLED'].includes(snapshots.get(active.data.id)?.status ?? '') ? active.data : undefined;
  const session = serverActive ?? localActive;
  const occurrence = schedule.data?.find(o => !o.restDay && !o.skipped && !o.completed);
  const recommended = templates.data?.find(t => t.id === (schedule.data ? occurrence?.templateId : dashboard.data?.todayTemplateId));
  const goal = dashboard.data?.weeklyGoal ?? settings.data?.weeklyGoal ?? 3;
  const completed = dashboard.data?.completedThisWeek ?? 0;
  return <div className="space-y-6">
    <div><p className="section-kicker">Today</p><h1 className="page-title">Your next workout</h1></div>
    <section className="today-plan space-y-3">
      {session ? <><h3 className="text-xl font-bold">{session.templateName}</h3><p>A workout is in progress.</p>
        <Link className="primary-button gap-2" to={`${session.workoutMode === 'STRENGTH' ? '/train/session' : '/sessions/new'}?sessionId=${session.id}`}><Play size={19} />Resume workout</Link></>
        : recommended ? <><p className="text-sm text-[var(--muted)]">Scheduled today</p><h3 className="text-2xl font-bold">{recommended.name}</h3>
          <p>{recommended.plannedSets} sets / {recommended.durationMinutes} min</p><button type="button" className="primary-button gap-2" disabled={busy || timedStart.isPending} onClick={async () => {
            if (recommended.workoutMode !== 'STRENGTH') { timedStart.mutate(recommended); return; }
            setBusy(true); try { const result = await startStrengthSession(recommended, undefined, occurrence?.id); navigate(`/train/session?sessionId=${result.id}`); }
            catch (e) { setError(String(e)); } finally { setBusy(false); }
          }}><Play size={19} />Start workout</button></>
        : <><h3 className="text-xl font-bold">Choose what to train</h3><p className="text-[var(--muted)]">{completed >= goal ? 'Your weekly goal is complete. Your routines are ready whenever you choose to train again.' : 'Your routines and previous targets are ready.'}</p>
          <Link className="primary-button" to="/train">Choose routine</Link></>}
      {error && <p role="alert">{error}</p>}
    </section>
    <div className="today-overview">
    <section className="space-y-2"><h2 className="font-semibold">This week</h2><p className="text-3xl font-bold tabular-nums">{Math.min(completed, goal)} / {goal} workouts</p>
      <progress className="h-2 w-full accent-teal-700" value={Math.min(completed, goal)} max={goal} aria-label="Weekly training goal" />
      {!!dashboard.data?.scheduledDue && <p className="text-sm text-[var(--muted)]">{dashboard.data.scheduledCompleted} of {dashboard.data.scheduledDue} scheduled workouts completed</p>}</section>
    {target.data && <section className="space-y-2 border-s border-[var(--border)] ps-4"><h3 className="font-semibold">Next time / {target.data.templateName}</h3><p className="font-bold">{target.data.target}</p><p className="text-sm text-[var(--muted)]">{target.data.reason}</p>
      <Link className="secondary-button" to={`/sessions/summary?sessionId=${target.data.generatedFromSessionId}`}>Review next target</Link></section>}
    </div>
    {settings.data && !settings.data.onboardingComplete && <Link className="secondary-button" to="/profile">Set your training preferences</Link>}
    {import.meta.env.VITE_ENGAGEMENT_ENABLED === 'true' && !!dashboard.data?.achievements.length && <section><h3 className="font-semibold">Milestones</h3><ul>{dashboard.data.achievements.map(a => <li key={a}>{a}</li>)}</ul></section>}
  </div>;
}
