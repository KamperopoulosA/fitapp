import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { redactRecovery } from './recovery';

export async function exportRecovery(value: unknown) {
  await saveRecoveryFile(JSON.stringify(redactRecovery(value), null, 2), 'json', 'application/json');
}

export async function exportRecoverySummary({ savedWorkouts, pendingChanges }: { savedWorkouts: number; pendingChanges: number }) {
  await saveRecoveryFile([
    'Density Coach - Offline data summary',
    `Created: ${new Date().toLocaleString()}`,
    `Workouts cached on this device: ${savedWorkouts}`,
    `Changes waiting to sync: ${pendingChanges}`,
    '',
    'This is a summary, not a backup. To upload pending changes, reconnect and retry sync in Density Coach.',
  ].join('\n'), 'txt', 'text/plain');
}

async function saveRecoveryFile(data: string, extension: string, mimeType: string) {
  const name = `density-recovery-${new Date().toISOString().slice(0, 10)}.${extension}`;
  if (Capacitor.isNativePlatform()) {
    const file = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Density Coach recovery', files: [file.uri], dialogTitle: 'Export recovery data' });
  } else {
    const url = URL.createObjectURL(new Blob([data], { type: mimeType })); const a = document.createElement('a');
    a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
