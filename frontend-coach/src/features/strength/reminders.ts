import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { dateInZone, getSchedule, type TrainingSettings } from './workspaceApi';
import { accountId } from '../../shared/offline/accountScope';

export function reminderDate(date: string, time: string, quietStart: string, quietEnd: string) {
  const result = new Date(`${date}T${time}:00`);
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const selected = minutes(time), start = minutes(quietStart), end = minutes(quietEnd);
  const quiet = start < end ? selected >= start && selected < end : start > end && (selected >= start || selected < end);
  if (quiet) {
    if (start > end && selected >= start) result.setDate(result.getDate() + 1);
    result.setHours(Math.floor(end / 60), end % 60, 0, 0);
  }
  return result;
}

async function cancelPending() {
  if (!Capacitor.isNativePlatform()) return;
  const pending = await LocalNotifications.getPending();
  const ours = pending.notifications.filter(n => n.id >= 60000 && n.id < 60200);
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map(n => ({ id: n.id })) });
}
let serial = Promise.resolve();
export function cancelTrainingReminders() {
  serial = serial.catch(() => undefined).then(cancelPending);
  return serial;
}
export function synchronizeReminders(settings: TrainingSettings, requestPermission = false) {
  const owner = accountId();
  serial = serial.catch(() => undefined).then(async () => {
    await cancelPending();
    if (!settings.remindersEnabled) return;
    if (!Capacitor.isNativePlatform()) throw new Error('Workout notifications are available in the Android app.');
    if (settings.timezone !== Intl.DateTimeFormat().resolvedOptions().timeZone) throw new Error('Use your device timezone for local reminders.');
    const permission = requestPermission ? await LocalNotifications.requestPermissions() : await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') throw new Error('Allow notifications in Android settings to enable workout reminders.');
    if (owner !== accountId() || settings.challengePausedAt) return;
    const from = dateInZone(settings.timezone); const end = new Date(`${from}T12:00:00Z`); end.setUTCDate(end.getUTCDate() + 27);
    const occurrences = await getSchedule(from, end.toISOString().slice(0, 10));
    if (owner !== accountId()) return;
    const notifications = occurrences.filter(s => !s.restDay && !s.skipped && !s.completed).map(s => reminderDate(s.date, settings.reminderTime, settings.quietStart, settings.quietEnd))
      .filter(date => date.getTime() > Date.now()).map((date, i) => ({
        id: 60000 + i, title: 'Your workout is ready', body: 'Your routine and previous targets are ready when you are.', schedule: { at: date },
      }));
    if (notifications.length) await LocalNotifications.schedule({ notifications });
    if (owner !== accountId()) await cancelPending();
  });
  return serial;
}
