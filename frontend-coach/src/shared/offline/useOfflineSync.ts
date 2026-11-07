import { useEffect, useState } from 'react';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import { getSyncMeta, listOfflineMutations } from './offlineDb';
import { listOfflineEvents, type SyncStatus } from './workoutQueue';
import { subscribeToSyncStatus, syncOfflineQueue } from './syncOfflineQueue';
import { useQueryClient } from '@tanstack/react-query';

export function useOfflineSync() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SyncStatus>(() =>
    isDevTrustedAuthSession() ? 'Local dev mode' : listOfflineEvents().length > 0 ? 'Saved on device' : 'Synced',
  );
  const [queuedCount, setQueuedCount] = useState(() => listOfflineEvents().length);
  const [lastSyncAt, setLastSyncAt] = useState<string | undefined>();
  const [lastError, setLastError] = useState<string | undefined>();

  useEffect(() => {
    const refreshQueue = async () => {
      const durableCount = (await listOfflineMutations()).length;
      const count = Math.max(durableCount, listOfflineEvents().length);
      const meta = await getSyncMeta();
      setQueuedCount(count);
      setLastSyncAt(meta?.lastSyncAt);
      setLastError(meta?.lastError);
      if (isDevTrustedAuthSession()) {
        setStatus('Local dev mode');
        return;
      }
      if (count > 0) setStatus((current) => current === 'Synced' ? 'Saved on device' : current);
    };
    let currentStatus: SyncStatus | undefined;
    const unsubscribe = subscribeToSyncStatus((next) => { currentStatus = next; setStatus(next); });
    const handleQueueChanged = () => void refreshQueue();
    const handleSynced = () => { void refreshQueue(); void queryClient.invalidateQueries(); };
    const retryTimer = window.setInterval(() => {
      if (currentStatus !== 'Conflict' && currentStatus !== 'Needs login') void syncOfflineQueue();
    }, 30_000);
    window.addEventListener('density-sync-completed', handleSynced);
    window.addEventListener('online', syncOfflineQueue);
    window.addEventListener('density-offline-queue-changed', handleQueueChanged);
    void refreshQueue();
    void syncOfflineQueue();

    return () => {
      unsubscribe();
      window.clearInterval(retryTimer);
      window.removeEventListener('density-sync-completed', handleSynced);
      window.removeEventListener('online', syncOfflineQueue);
      window.removeEventListener('density-offline-queue-changed', handleQueueChanged);
    };
  }, [queryClient]);

  return { status, queuedCount, lastSyncAt, lastError, syncNow: syncOfflineQueue };
}
