import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../shared/auth/AuthProvider';
import { accountStorage } from '../../shared/offline/accountScope';
import { Sheet } from '../../shared/components/Sheet';
import { Tabs } from '../../shared/components/Tabs';
import type { UpdateTrainingProfileRequestDto } from '../../shared/api/dtos';
import { useTemplatesQuery } from '../templates/hooks';
import { useTrainingProfileQuery } from '../coach/hooks';
import { dateInZone, getSchedule, getSettings, saveSettings, type TrainingSettings } from './workspaceApi';
import { SyncCenter } from './SyncCenter';
import { synchronizeReminders } from './reminders';

const sections = [
  { value: 'training', label: 'Training' },
  { value: 'schedule', label: 'Schedule' },
  { value: 'sync', label: 'Offline & Sync' },
  { value: 'settings', label: 'Settings' },
] as const;
type ProfileTab = typeof sections[number]['value'];

function isTimezone(value: string) {
  if (!value.trim()) return false;
  try { dateInZone(value.trim()); return true; } catch { return false; }
}

export function TrainingProfilePage() {
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = sections.find(section => section.value === params.get('tab'))?.value ?? 'training';
  const settings = useQuery({ queryKey: ['training-settings'], queryFn: getSettings }); const profile = useTrainingProfileQuery();
  return <div className="space-y-5">
    <div className="toolbar-band"><div><p className="section-kicker">Profile</p><h1 className="page-title">{auth.user?.displayName ?? 'Your training'}</h1></div><button type="button" className="icon-button" title="Sign out" aria-label="Sign out" onClick={auth.signOut}><LogOut aria-hidden="true" /></button></div>
    <Tabs label="Profile sections" items={sections} value={tab} onChange={value => {
      const next = new URLSearchParams(params);
      next.set('tab', value);
      setParams(next, { preventScrollReset: true });
    }}>
      {settings.data && profile.data ? <ProfileWorkspace initial={settings.data} initialProfile={profile.data} tab={tab} /> :
        tab === 'sync' ? <SyncCenter /> :
        settings.isPending || profile.isPending ? <p role="status">Loading your training preferences...</p> :
        <div className="space-y-3">
          <p role="alert" className="error-notice">Training preferences are unavailable. Reconnect and try again.</p>
          <button type="button" className="secondary-button" onClick={() => { void settings.refetch(); void profile.refetch(); }}>Retry</button>
        </div>}
    </Tabs>
  </div>;
}
function ProfileWorkspace({ initial, initialProfile, tab }: { initial: TrainingSettings; initialProfile: UpdateTrainingProfileRequestDto; tab: ProfileTab }) {
  const auth = useAuth(); const client = useQueryClient(); const templates = useTemplatesQuery();
  const [draft, setDraft] = useState({ ...initial, timezone: !initial.onboardingComplete ? Intl.DateTimeFormat().resolvedOptions().timeZone : initial.timezone }); const [profile, setProfile] = useState(initialProfile);
  const [theme, setTheme] = useState(accountStorage.getItem('theme') ?? 'light');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [saved, setSaved] = useState(false);
  const [setup, setSetup] = useState(!initial.onboardingComplete); const [step, setStep] = useState(0);
  const [date, setDate] = useState(''); const [moveDate, setMoveDate] = useState(''); const [routine, setRoutine] = useState('');
  const timezoneValid = isTimezone(draft.timezone);
  const today = dateInZone(timezoneValid ? draft.timezone.trim() : isTimezone(initial.timezone) ? initial.timezone.trim() : 'UTC'); const rangeEnd = new Date(`${today}T12:00Z`); rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 13);
  const schedule = useQuery({ queryKey: ['schedule', today], queryFn: () => getSchedule(today, rangeEnd.toISOString().slice(0, 10)) });
  const save = async () => {
    if (!timezoneValid) { setError('Enter a valid time zone in Settings before saving.'); return; }
    setBusy(true); setError(''); setSaved(false);
    try {
      const next = await saveSettings({ ...draft, timezone: draft.timezone.trim(), onboardingComplete: true }, { ...profile, trainingDaysPerWeek: draft.weeklyGoal });
      setDraft(next); setSaved(true); setSetup(false); void client.invalidateQueries();
      if (import.meta.env.VITE_ENGAGEMENT_ENABLED === 'true') {
        try { await synchronizeReminders(next, next.remindersEnabled); } catch (e) { setError(`Preferences saved. Reminders need attention: ${e instanceof Error ? e.message : String(e)}`); }
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Your changes were not saved. Retry.'); } finally { setBusy(false); }
  };
  const training = <div className="space-y-4"><label className="block">Training goal<input className="form-input" required value={profile.goal} onChange={e => setProfile({ ...profile, goal: e.target.value })} /></label>
    <label className="block">Experience<select className="form-input" value={profile.experienceLevel} onChange={e => setProfile({ ...profile, experienceLevel: e.target.value as typeof profile.experienceLevel })}>{['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].map(v => <option key={v}>{v}</option>)}</select></label>
    <div className="grid grid-cols-2 gap-3"><label>Weekly goal<input className="form-input" type="number" min={1} max={7} value={draft.weeklyGoal} onChange={e => setDraft({ ...draft, weeklyGoal: e.target.valueAsNumber })} /></label>
      <label>Session minutes<input className="form-input" type="number" min={10} max={180} value={profile.preferredSessionMinutes} onChange={e => setProfile({ ...profile, preferredSessionMinutes: e.target.valueAsNumber })} /></label></div>
    <label className="block">Equipment<input className="form-input" value={profile.equipment.join(', ')} onChange={e => setProfile({ ...profile, equipment: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })} /></label>
    <label className="block">Training constraints<textarea className="form-input" value={profile.constraintNotes} onChange={e => setProfile({ ...profile, constraintNotes: e.target.value })} /></label>
    <label className="block">Progression preference<select className="form-input" value={profile.progressionAggressiveness} onChange={e => setProfile({ ...profile, progressionAggressiveness: e.target.value as typeof profile.progressionAggressiveness })}>{['CONSERVATIVE', 'BALANCED', 'AGGRESSIVE'].map(v => <option key={v}>{v}</option>)}</select></label></div>;
  const weekly = <div className="space-y-3"><h3 className="font-semibold">Weekly schedule</h3>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day, index) => <label className="weekly-day" key={day}><span>{day}</span>
    <select className="form-input" value={draft.weeklyPattern?.find(d => d.dayOfWeek === index + 1)?.templateId ?? ''} onChange={e => setDraft({ ...draft, weeklyPattern: [...draft.weeklyPattern?.filter(d => d.dayOfWeek !== index + 1) ?? [], { dayOfWeek: index + 1, templateId: e.target.value || null }] })}>
      <option value="">Rest day</option>{templates.data?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>)}</div>;
  return <div className="profile-workspace">
    {tab === 'sync' ? <SyncCenter /> : <form className="space-y-5" onSubmit={e => { e.preventDefault(); void save(); }}>
      {tab === 'training' && training}
      {tab === 'schedule' && <div className="space-y-5">{weekly}<section className="border-t border-[var(--border)] pt-5 space-y-3"><h3 className="font-semibold">One-time changes</h3>
        <label className="block">Workout date<input className="form-input" type="date" min={today} value={date} onChange={e => setDate(e.target.value)} /></label>
        <label className="block">Routine<select className="form-input" value={routine} onChange={e => setRoutine(e.target.value)}><option value="">Choose routine</option>{templates.data?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label className="block">Move to date<input className="form-input" type="date" min={today} value={moveDate} onChange={e => setMoveDate(e.target.value)} /></label>
        <div className="flex flex-wrap gap-2"><button type="button" className="secondary-button" disabled={!date} onClick={() => setDraft({ ...draft, scheduleExceptions: [...draft.scheduleExceptions?.filter(e => e.date !== date) ?? [], { date, templateId: routine || null, skipped: true }] })}>Skip date</button>
          <button type="button" className="secondary-button" disabled={!date || !routine || !moveDate || date === moveDate} onClick={() => setDraft({ ...draft, scheduleExceptions: [...draft.scheduleExceptions?.filter(e => e.date !== date && e.date !== moveDate) ?? [], { date, templateId: routine, skipped: true }, { date: moveDate, templateId: routine, skipped: false }] })}>Reschedule</button></div>
        <ul className="space-y-2">{draft.scheduleExceptions?.map(e => <li className="flex justify-between items-center" key={e.date}><span>{e.date} · {e.skipped ? 'Skipped' : templates.data?.find(t => t.id === e.templateId)?.name ?? 'Workout'}</span><button type="button" className="text-button" onClick={() => setDraft({ ...draft, scheduleExceptions: draft.scheduleExceptions?.filter(item => item !== e) })}>Reset</button></li>)}</ul>
      </section><section className="border-t border-[var(--border)] pt-5"><h3 className="font-semibold">Next two weeks</h3><ul className="divide-y divide-[var(--border)]">{schedule.data?.map(o => <li key={o.id} className="py-3 text-sm">{o.date} · {o.completed ? 'Completed' : o.skipped ? 'Skipped' : o.restDay ? 'Rest' : templates.data?.find(t => t.id === o.templateId)?.name ?? 'Workout'}</li>)}</ul></section></div>}
      {tab === 'settings' && <div className="space-y-4"><label className="block">Weight units<select className="form-input" value={draft.loadUnit} onChange={e => setDraft({ ...draft, loadUnit: e.target.value as 'kg' | 'lb' })}><option>kg</option><option>lb</option></select></label>
        <label className="block">Timezone<input className="form-input" value={draft.timezone} spellCheck={false} aria-invalid={!timezoneValid} aria-describedby={!timezoneValid ? 'timezone-error' : undefined} onChange={e => setDraft({ ...draft, timezone: e.target.value })} /></label>
        {!timezoneValid && <p id="timezone-error" className="field-error">Enter a valid time zone, for example Europe/Athens.</p>}
        <label className="block">Appearance<select className="form-input" value={theme} onChange={e => { setTheme(e.target.value); accountStorage.setItem('theme', e.target.value); document.documentElement.dataset.theme = e.target.value; }}><option value="light">Light</option><option value="dark">Dark</option></select></label>
        {import.meta.env.VITE_ENGAGEMENT_ENABLED === 'true' && <fieldset className="space-y-3"><legend>Reminders</legend><label className="flex items-center gap-3 min-h-12"><input type="checkbox" checked={draft.remindersEnabled} onChange={e => setDraft({ ...draft, remindersEnabled: e.target.checked })} />Workout reminders</label>
          {(['reminderTime', 'quietStart', 'quietEnd'] as const).map(key => <label className="block" key={key}>{key === 'reminderTime' ? 'Reminder time' : key === 'quietStart' ? 'Quiet from' : 'Quiet until'}<input className="form-input" type="time" value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>)}</fieldset>}
        <p className="text-xs text-[var(--muted)]">Build {import.meta.env.VITE_BUILD_ID ?? 'development'}</p>{auth.user?.role === 'ADMIN' && <Link className="secondary-button" to="/admin">Admin</Link>}</div>}
      <button className="primary-button w-full" disabled={busy} type="submit">{busy ? 'Saving...' : tab === 'schedule' ? 'Save schedule' : 'Save preferences'}</button>
      {saved && <p role="status" className="saved-indicator">Saved on device. Upload status is in Offline & Sync.</p>}{error && <p role="alert" className="error-notice">{error}</p>}
    </form>}
    {setup && tab === 'training' && <Sheet title="Set up training" full onClose={() => setSetup(false)}><form className="space-y-5" onSubmit={e => { e.preventDefault(); if (step < 2) setStep(step + 1); else void save(); }}>
      <p className="text-sm text-[var(--muted)]">{step + 1} / 3</p>{step === 0 ? training : step === 1 ? <div className="space-y-4"><label className="block">Weight units<select className="form-input" value={draft.loadUnit} onChange={e => setDraft({ ...draft, loadUnit: e.target.value as 'kg' | 'lb' })}><option>kg</option><option>lb</option></select></label><label className="block">Equipment<input className="form-input" value={profile.equipment.join(', ')} onChange={e => setProfile({ ...profile, equipment: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })} /></label></div> : weekly}
      {error && <p role="alert" className="error-notice">{error}</p>}<button type="submit" className="primary-button w-full" disabled={busy}>{step < 2 ? 'Continue' : busy ? 'Saving...' : 'Save training profile'}</button>
      {step > 0 && <button type="button" className="secondary-button w-full" onClick={() => setStep(step - 1)}>Back</button>}
    </form></Sheet>}
  </div>;
}
