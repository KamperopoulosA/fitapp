import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, RefreshCw } from 'lucide-react';
import type { SessionDto, SyncMutationResultDto } from '../../shared/api/dtos';
import { apiRequest } from '../../shared/api/client';
import { useAuth } from '../../shared/auth/AuthProvider';
import { useOfflineSync } from '../../shared/offline/useOfflineSync';
import { commitOfflineChanges, getSyncValue, listCachedSessions, listOfflineMutations } from '../../shared/offline/offlineDb';
import { recoverRoutineAsCopy } from '../../shared/offline/recovery';
import { exportRecovery, exportRecoverySummary } from '../../shared/offline/exportRecovery';
import { Sheet } from '../../shared/components/Sheet';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';

export function SyncCenter() {
  const sync = useOfflineSync(); const auth = useAuth(); const client = useQueryClient();
  const queued = useQuery({ queryKey: ['sync-recovery'], queryFn: async () => Promise.all((await listOfflineMutations()).map(async mutation => ({ mutation, failure: await getSyncValue<SyncMutationResultDto>(`failure:${mutation.clientMutationId}`) }))), refetchInterval: 2000 });
  const [error, setError] = useState(''); const [remote, setRemote] = useState<SessionDto | null>(null); const [confirmed, setConfirmed] = useState(false); const [busy, setBusy] = useState(false);
  const refresh = () => { void client.invalidateQueries(); void syncOfflineQueue(); };
  const legacy = localStorage.getItem('densityCoach.offlineWorkoutQueue');
  const [backup, setBackup] = useState<{ mutations: Awaited<ReturnType<typeof listOfflineMutations>>; sessions: SessionDto[] } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  async function downloadBackup(format: 'summary' | 'json') {
    if (!backup || exporting) return;
    setExporting(true);
    setExportError('');
    try {
      if (format === 'summary') {
        await exportRecoverySummary({ savedWorkouts: backup.sessions.length, pendingChanges: backup.mutations.length });
      } else {
        await exportRecovery({ exportedAt: new Date().toISOString(), ownerUserId: auth.user?.id, ...backup });
      }
    } catch { setExportError('Could not save the file. Try again.'); }
    finally { setExporting(false); }
  }
  return <section className="space-y-4"><h2 className="text-xl font-bold">Offline & Sync</h2>
    <p role="status">{sync.status} · {sync.queuedCount} queued</p>{sync.lastSyncAt && <p className="text-sm text-[var(--muted)]">Last sync {new Date(sync.lastSyncAt).toLocaleString()}</p>}
    {sync.lastError && <p className="warning-notice">{sync.lastError}</p>}
    <div className="flex flex-wrap gap-2"><button className="secondary-button gap-2" disabled={sync.status === 'Syncing' || busy} onClick={() => void sync.syncNow()}><RefreshCw size={18} />Retry sync</button>
      <button className="secondary-button gap-2" onClick={async () => {
        setExportError('');
        try {
          const [mutations, sessions] = await Promise.all([listOfflineMutations(), listCachedSessions()]);
          setBackup({ mutations, sessions });
        } catch { setError('Could not read data saved on this device. Try again.'); }
      }}><Download size={18} aria-hidden="true" />Download offline data</button></div>
    {backup && <Sheet title="Offline data on this device" onClose={() => { if (!exporting) setBackup(null); }}>
      <div className="space-y-3">
        <dl className="space-y-1">
          <div className="flex justify-between gap-3"><dt>Workouts cached</dt><dd>{backup.sessions.length}</dd></div>
          <div className="flex justify-between gap-3"><dt>Changes waiting to sync</dt><dd>{backup.mutations.length}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="primary-button" disabled={exporting} onClick={() => void downloadBackup('summary')}>Download summary (.txt)</button>
          <button type="button" className="secondary-button" disabled={exporting} onClick={() => void downloadBackup('json')}>Download recovery file (.json)</button>
        </div>
        <p className="text-sm text-[var(--muted)]">The recovery file may contain personal workout and profile data, but no login credentials. It does not sync your data and cannot be imported here.</p>
        {exportError && <p role="alert" className="error-notice">{exportError}</p>}
      </div>
    </Sheet>}
    {(sync.status === 'Needs login' || auth.syncBlockedNeedsLogin) && <button className="primary-button" onClick={auth.connectRealAccount}>Log in to sync</button>}
    <ul className="divide-y divide-[var(--border)]">{queued.data?.map(({ mutation, failure }) => <li key={mutation.clientMutationId} className="py-3 space-y-2">
      <p className="font-semibold">{mutation.operation.toLowerCase().replaceAll('_', ' ')}</p><p className="text-sm text-[var(--muted)]">{failure?.error ?? 'Saved on device'}</p>
      {failure && mutation.operation === 'UPDATE_TEMPLATE' && <button className="secondary-button" disabled={busy} onClick={async () => {
        setBusy(true); try { await recoverRoutineAsCopy(mutation); refresh(); } catch (e) { setError(String(e)); } finally { setBusy(false); }
      }}>Save local routine as a copy</button>}
      {failure && mutation.operation === 'UPDATE_SETTINGS' && <button className="secondary-button" disabled={busy} onClick={async () => {
        setBusy(true); try {
          const server = await apiRequest<{ version: number }>('/api/v1/training/settings'); const id = `resolve-${crypto.randomUUID()}`;
          const all = await listOfflineMutations(); const replacement = { ...mutation, clientMutationId: id, body: { ...mutation.body, expectedVersion: server.version } };
          await commitOfflineChanges([], [replacement, ...all.filter(m => m.dependsOn?.includes(mutation.clientMutationId)).map(m => ({ ...m, dependsOn: m.dependsOn?.map(d => d === mutation.clientMutationId ? id : d) }))], [mutation.clientMutationId]); refresh();
        } catch (e) { setError(String(e)); } finally { setBusy(false); }
      }}>Apply my local preferences over server version</button>}
    </li>)}</ul>
    {sync.status === 'Conflict' && <button className="secondary-button" onClick={async () => { try { setRemote(await apiRequest<SessionDto>('/api/v1/sessions/active')); } catch (e) { setError(String(e)); } }}>Review server active workout</button>}
    {remote && <div className="border-y border-[var(--border)] py-4 space-y-3"><h3 className="font-semibold">{remote.templateName}</h3>
      <Link className="secondary-button" to={`${remote.workoutMode === 'STRENGTH' ? '/train/session' : '/sessions/new'}?sessionId=${remote.id}`}>Resume server workout</Link>
      <label className="flex items-start gap-3"><input className="mt-1" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />Cancel this server workout. My queued local workout will be kept.</label>
      <button className="secondary-button" disabled={!confirmed || busy} onClick={async () => { setBusy(true); try { await apiRequest(`/api/v1/sessions/${remote.id}/cancel`, { method: 'POST' }); setRemote(null); refresh(); } catch (e) { setError(String(e)); } finally { setBusy(false); } }}>Cancel server workout and retry</button></div>}
    {legacy && legacy !== '[]' && <div className="warning-notice space-y-2"><h3 className="font-semibold">Legacy data needs ownership review</h3><button className="secondary-button" onClick={() => { try { void exportRecovery({ ownership: 'unverified', mutations: JSON.parse(legacy) }).catch(e => setError(String(e))); } catch { setError('Legacy data is malformed; it remains untouched on this device.'); } }}>Export legacy data</button></div>}
    {error && <p role="alert" className="error-notice">{error}</p>}
  </section>;
}
