import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { useAuth } from '../../shared/auth/AuthProvider';
import { useOfflineSync } from '../../shared/offline/useOfflineSync';
import { accountStorage } from '../../shared/offline/accountScope';
import { useTemplatesQuery } from '../templates/hooks';
import { useTrainingProfileQuery, useUpdateTrainingProfileMutation } from '../coach/hooks';
import { challengeAction, getDashboard, getSettings, saveSettings, type TrainingSettings } from './workspaceApi';
import { synchronizeReminders } from './reminders';
import type { ExperienceLevelDto } from '../../shared/api/dtos';

export function ProfilePage() {
  const settings = useQuery({ queryKey: ['training-settings'], queryFn: getSettings });
  if (settings.isPending) return <p>Loading profile...</p>;
  if (!settings.data) return <p role="alert">{settings.error?.message}</p>;
  return <ProfileForm initial={settings.data} />;
}
function ProfileForm({ initial }: { initial: TrainingSettings }) {
  const auth = useAuth(); const sync = useOfflineSync(); const queryClient = useQueryClient();
  const routines = useTemplatesQuery(); const profile = useTrainingProfileQuery(); const updateProfile = useUpdateTrainingProfileMutation();
  const dashboard = useQuery({ queryKey: ['training-dashboard'], queryFn: getDashboard });
  const [draft, setDraft] = useState({ ...initial, timezone: !initial.onboardingComplete ? Intl.DateTimeFormat().resolvedOptions().timeZone : initial.timezone });
  const [theme, setTheme] = useState(accountStorage.getItem('theme') ?? 'light');
  const [date, setDate] = useState(''); const [templateId, setTemplateId] = useState('');
  const [saved, setSaved] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [goal, setGoal] = useState<string | undefined>();
  const [experience, setExperience] = useState<ExperienceLevelDto | undefined>();
  const [equipment, setEquipment] = useState<string | undefined>();
  const [minutes, setMinutes] = useState<number | undefined>();
  return <div className="space-y-6"><div className="toolbar-band"><div><p className="section-kicker">Profile</p><h2 className="page-title">Your training</h2></div>
    <button type="button" title="Sign out" aria-label="Sign out" onClick={auth.signOut}><LogOut /></button></div>
    <p>{auth.user?.displayName}</p>
    <p className="text-xs text-[var(--muted)]">Build {import.meta.env.VITE_BUILD_ID ?? 'development'}</p>
    {localStorage.getItem('densityCoach.offlineWorkoutQueue') && localStorage.getItem('densityCoach.offlineWorkoutQueue') !== '[]' && <p role="status" className="text-amber-700">Older unsynced workouts remain on this device in the legacy store. They need ownership recovery before upload. Do not clear application data.</p>}
    <form className="space-y-4" onSubmit={async e => {
      e.preventDefault(); setError(''); setSaved(false); setBusy(true);
      try {
        if (!profile.data) throw new Error('Training profile is not available yet. Reconnect once to cache it.');
        await updateProfile.mutateAsync({ ...profile.data, goal: goal ?? profile.data.goal, trainingDaysPerWeek: draft.weeklyGoal,
          experienceLevel: experience ?? profile.data.experienceLevel, preferredSessionMinutes: minutes ?? profile.data.preferredSessionMinutes,
          equipment: equipment === undefined ? profile.data.equipment : equipment.split(',').map(value => value.trim()).filter(Boolean) });
        await synchronizeReminders(draft, draft.remindersEnabled);
        await saveSettings({ ...draft, onboardingComplete: true }); setSaved(true);
        void queryClient.invalidateQueries({ queryKey: ['training-settings'] }); void queryClient.invalidateQueries({ queryKey: ['training-dashboard'] });
      } catch (e) { setError(e instanceof Error ? e.message : 'Profile could not be saved.'); } finally { setBusy(false); }
    }}>
      <h3 className="font-bold text-lg">Preferences</h3>
      <label className="block">Training goal<input className="form-input" value={goal ?? profile.data?.goal ?? ''} onChange={e => setGoal(e.target.value)} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Experience<select className="form-input" value={experience ?? profile.data?.experienceLevel ?? 'BEGINNER'} onChange={e => setExperience(e.target.value as ExperienceLevelDto)}>{['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(level => <option key={level}>{level}</option>)}</select></label>
        <label>Session minutes<input className="form-input" type="number" min={10} max={180} value={minutes ?? profile.data?.preferredSessionMinutes ?? 30} onChange={e => setMinutes(e.target.valueAsNumber)} /></label>
        <label>Workouts per week<input className="form-input" type="number" min={1} max={7} value={draft.weeklyGoal} onChange={e => setDraft({ ...draft, weeklyGoal: e.target.valueAsNumber })} /></label>
        <label>Weight units<select className="form-input" value={draft.loadUnit} onChange={e => setDraft({ ...draft, loadUnit: e.target.value as 'kg' | 'lb' })}><option>kg</option><option>lb</option></select></label>
        <label>Timezone<input className="form-input" required value={draft.timezone} onChange={e => setDraft({ ...draft, timezone: e.target.value })} /></label>
        <label>Appearance<select className="form-input" value={theme} onChange={e => { setTheme(e.target.value); accountStorage.setItem('theme', e.target.value); document.documentElement.dataset.theme = e.target.value; }}><option value="light">Light</option><option value="dark">Dark</option></select></label>
      </div>
      <label className="block">Available equipment<input className="form-input" value={equipment ?? profile.data?.equipment.join(', ') ?? ''} onChange={e => setEquipment(e.target.value)} /></label>
      <h3 className="border-t border-[var(--border)] pt-5 font-bold text-lg">Workout schedule</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><label>Date<input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Routine<select className="form-input" value={templateId} onChange={e => setTemplateId(e.target.value)}><option value="">Choose routine</option>{routines.data?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <button className="secondary-button self-end" type="button" disabled={!date || !templateId} onClick={() => { setDraft({ ...draft, schedule: [...draft.schedule.filter(s => !(s.date === date && s.templateId === templateId)), { date, templateId }] }); setDate(''); }}>Schedule</button></div>
      <ul className="divide-y divide-[var(--border)]">{draft.schedule.map(s => <li key={`${s.date}-${s.templateId}`} className="flex justify-between items-center gap-2 py-2"><span>{s.date} · {routines.data?.find(t => t.id === s.templateId)?.name ?? 'Routine'}</span>
        <button type="button" aria-label={`Remove schedule ${s.date}`} title="Remove scheduled workout" onClick={() => setDraft({ ...draft, schedule: draft.schedule.filter(item => item !== s) })}><Trash2 size={18} /></button></li>)}</ul>
      <button className="primary-button" disabled={busy} type="submit">{busy ? 'Saving...' : 'Save preferences'}</button>
      {import.meta.env.VITE_ENGAGEMENT_ENABLED === 'true' && <fieldset className="space-y-3"><legend className="font-semibold">Workout reminders</legend>
        <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.remindersEnabled} onChange={e => setDraft({ ...draft, remindersEnabled: e.target.checked })} />Enable Android reminders</label>
        <div className="grid grid-cols-3 gap-2"><label>Time<input className="form-input" type="time" value={draft.reminderTime} onChange={e => setDraft({ ...draft, reminderTime: e.target.value })} /></label>
          <label>Quiet from<input className="form-input" type="time" value={draft.quietStart} onChange={e => setDraft({ ...draft, quietStart: e.target.value })} /></label>
          <label>Quiet until<input className="form-input" type="time" value={draft.quietEnd} onChange={e => setDraft({ ...draft, quietEnd: e.target.value })} /></label></div>
      </fieldset>}
      {saved && <p role="status">Saved on this device. Sync Center shows the upload status.</p>}{error && <p role="alert" className="text-red-600">{error}</p>}
    </form>
    <section className="border-t border-[var(--border)] pt-5 space-y-3"><h3 className="font-bold text-lg">Sync Center</h3>
      <p>{sync.status} · {sync.queuedCount} queued</p>{sync.lastSyncAt && <p className="text-sm">Last sync: {new Date(sync.lastSyncAt).toLocaleString()}</p>}
      {sync.lastError && <p role="status" className="break-words text-amber-700">{sync.lastError}</p>}
      <button type="button" className="secondary-button gap-2" disabled={sync.status === 'Syncing'} onClick={() => void sync.syncNow()}><RefreshCw size={18} />Retry sync</button></section>
    {import.meta.env.VITE_ENGAGEMENT_ENABLED === 'true' && <section className="border-t border-[var(--border)] pt-5 space-y-3"><h3 className="font-bold text-lg">Four-week consistency challenge</h3>
      <p>{dashboard.data?.challengeWeek ? `Week ${dashboard.data.challengeWeek} · ${dashboard.data.challengeWeeksCompleted} goals reached${dashboard.data.challengePaused ? ' · Paused' : ''}` : 'Your own weekly workout goal, for four weeks.'}</p>
      <div className="flex flex-wrap gap-2">{(draft.challengeStarted ? [draft.challengePausedAt ? 'RESUME' : 'PAUSE', 'LEAVE'] : ['JOIN']).map(action => <button className="secondary-button" type="button" key={action} onClick={async () => {
        try { setDraft(await challengeAction(action as 'JOIN' | 'PAUSE' | 'RESUME' | 'LEAVE')); void queryClient.invalidateQueries({ queryKey: ['training-dashboard'] }); }
        catch (e) { setError(String(e)); }
      }}>{action.toLowerCase()}</button>)}</div></section>}
    <Link to="/coach" className="secondary-button">Training profile and coach</Link>
    {auth.user?.role === 'ADMIN' && <Link to="/admin" className="secondary-button ml-2">Admin</Link>}
  </div>;
}
