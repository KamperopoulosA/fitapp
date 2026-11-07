import { apiRequest } from '../../shared/api/client';
import { accountId, accountStorage } from '../../shared/offline/accountScope';
import { commitOfflineChanges, getSyncValue, listCachedSessions, listOfflineMutations } from '../../shared/offline/offlineDb';
import type { TrainingProfileDto, UpdateTrainingProfileRequestDto, SyncMutationDto } from '../../shared/api/dtos';
import { createClientRequestId, NetworkError } from '../../shared/offline/workoutQueue';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';

export type TrainingSettings = {
  weeklyPattern?: { dayOfWeek: number; templateId: string | null }[];
  scheduleExceptions?: { date: string; templateId: string | null; skipped: boolean }[];
  weeklyEffectiveFrom?: string;
  version?: number;
  timezone: string; loadUnit: 'kg' | 'lb'; weeklyGoal: number; onboardingComplete: boolean;
  schedule: { date: string; templateId: string }[]; remindersEnabled: boolean; reminderTime: string; quietStart: string; quietEnd: string;
  challengeStarted?: string; challengePausedAt?: string; challengePausedDays: number;
};
export const defaultSettings = (): TrainingSettings => ({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, loadUnit: 'kg', weeklyGoal: 3,
  onboardingComplete: false, schedule: [], remindersEnabled: false, reminderTime: '18:00', quietStart: '22:00', quietEnd: '08:00', challengePausedDays: 0 });
export type Dashboard = { todayTemplateId?: string; completedThisWeek: number; weeklyGoal: number; scheduledDue: number; scheduledCompleted: number;
  achievements: string[]; challengeWeek: number; challengePaused: boolean; challengeWeeksCompleted: number };
export type ExerciseTrend = { comparisonKey: string; name: string; loadType: string; targetKind: string;
  points: { date: string; reps: number; seconds: number; volumeKg: number; heaviestKg: number }[];
  mostRepsAtLoad?: { loadKg: number; reps: number }[]; longestHoldSeconds?: number };
export async function cachedRequest<T>(key: string, path: string, fallback?: T): Promise<T> {
  const owner = accountId();
  try { const data = await apiRequest<T>(path); if (owner === accountId()) accountStorage.setItem(key, JSON.stringify(data)); return data; }
  catch (error) { if (!(error instanceof NetworkError)) throw error;
    const raw = accountStorage.getItem(key); if (raw) return JSON.parse(raw) as T;
    if (fallback !== undefined) return fallback; throw error;
  }
}
export async function getSettings() {
  if ((await listOfflineMutations()).some(m => m.operation === 'UPDATE_SETTINGS')) {
    const pending = await getSyncValue<TrainingSettings>('training.settings'); if (pending) return pending;
    const old = accountStorage.getItem('training.settings'); if (old) return JSON.parse(old) as TrainingSettings;
  }
  const settings = await cachedRequest<TrainingSettings>('training.settings', '/api/v1/training/settings', defaultSettings());
  accountStorage.setItem('loadUnit', settings.loadUnit);
  return settings;
}
export async function saveSettings(settings: TrainingSettings, profile?: UpdateTrainingProfileRequestDto) {
  const pending = await listOfflineMutations(); const createdAt = new Date().toISOString();
  const profileId = createClientRequestId('profile');
  const body = { ...settings, expectedVersion: settings.version ?? 0, weeklyEffectiveFrom: dateInZone(settings.timezone) };
  const saved = { ...settings, version: (settings.version ?? 0) + 1 };
  const mutations: SyncMutationDto[] = profile ? [{ clientMutationId: profileId, operation: 'UPDATE_TRAINING_PROFILE', body: profile, createdAt,
    dependsOn: pending.filter(m => m.operation === 'UPDATE_TRAINING_PROFILE').map(m => m.clientMutationId) }] : [];
  mutations.push({ clientMutationId: createClientRequestId('settings'), operation: 'UPDATE_SETTINGS', body, createdAt,
    dependsOn: [...pending.filter(m => m.operation === 'UPDATE_SETTINGS' || m.operation === 'CREATE_TEMPLATE' || m.operation === 'UPDATE_TEMPLATE').map(m => m.clientMutationId), ...(profile ? [profileId] : [])] });
  await commitOfflineChanges([{ store: 'syncMeta', id: 'training.settings', value: saved },
    ...(profile ? [{ store: 'trainingProfile' as const, id: 'current', value: { ...profile, updatedAt: createdAt } satisfies TrainingProfileDto }] : [])], mutations);
  accountStorage.setItem('training.settings', JSON.stringify(saved));
  accountStorage.setItem('loadUnit', settings.loadUnit);
  window.dispatchEvent(new Event('density-offline-queue-changed')); void syncOfflineQueue();
  return saved;
}
export function dateInZone(timezone: string, instant = new Date()) { return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant); }
export type ScheduleOccurrence = { id: string; date: string; timezone: string; templateId: string | null; restDay: boolean; skipped: boolean; completed: boolean };
export async function getSchedule(from: string, to: string): Promise<ScheduleOccurrence[]> {
  try {
    const result = await apiRequest<ScheduleOccurrence[]>(`/api/v1/training/schedule?from=${from}&to=${to}`);
    const pending = (await listOfflineMutations()).some(m => m.operation === 'UPDATE_SETTINGS');
    if (!pending) { accountStorage.setItem(`schedule.${from}.${to}`, JSON.stringify(result)); return result; }
  } catch (error) { if (!(error instanceof NetworkError)) throw error; }
  const settings = await getSettings();
  const completed = (await listCachedSessions()).filter(s => s.status === 'COMPLETED'); const result: ScheduleOccurrence[] = [];
  const cached: ScheduleOccurrence[] = JSON.parse(accountStorage.getItem(`schedule.${from}.${to}`) ?? '[]');
  for (let date = from; date <= to;) {
    const day = new Date(`${date}T12:00:00Z`); const dow = day.getUTCDay() || 7;
    const exception = settings.scheduleExceptions?.find(e => e.date === date);
    const templateId = exception ? exception.templateId : settings.schedule.find(e => e.date === date)?.templateId ?? settings.weeklyPattern?.find(d => d.dayOfWeek === dow)?.templateId ?? null;
    const old = cached.find(e => e.date === date); const id = `${accountId()}:${date}`;
    result.push(old && date < dateInZone(settings.timezone) ? old : { id, date, timezone: settings.timezone, templateId,
      restDay: templateId === null, skipped: exception?.skipped ?? false, completed: completed.some(s => s.scheduleOccurrenceId === id) });
    day.setUTCDate(day.getUTCDate() + 1); date = day.toISOString().slice(0, 10);
  }
  return result;
}
export function getDashboard() { return cachedRequest<Dashboard>('training.dashboard', '/api/v1/training/dashboard',
  { completedThisWeek: 0, weeklyGoal: 3, scheduledDue: 0, scheduledCompleted: 0, achievements: [], challengeWeek: 0, challengePaused: false, challengeWeeksCompleted: 0 }); }
export function getTrends() { return cachedRequest<ExerciseTrend[]>('training.trends', '/api/v1/training/trends', []); }
export async function challengeAction(action: 'JOIN' | 'PAUSE' | 'RESUME' | 'LEAVE') {
  const settings = await apiRequest<TrainingSettings>('/api/v1/training/challenge', { method: 'POST', body: JSON.stringify({ action }) });
  accountStorage.setItem('training.settings', JSON.stringify(settings)); return settings;
}
