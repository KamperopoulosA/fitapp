import { useEffect, useState } from 'react';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import { getSyncMeta, listOfflineMutations } from './offlineDb';
import { listOfflineEvents, type SyncStatus } from './workoutQueue';
import { subscribeToSyncStatus, syncOfflineQueue } from './syncOfflineQueue';

export function useOfflineSync() {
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
      if (count > 0) {
        setStatus('Saved on device');
      }
    };
    const unsubscribe = subscribeToSyncStatus(setStatus);
    const handleQueueChanged = () => void refreshQueue();
    window.addEventListener('online', syncOfflineQueue);
    window.addEventListener('density-offline-queue-changed', handleQueueChanged);
    void refreshQueue();
    void syncOfflineQueue();

    return () => {
      unsubscribe();
      window.removeEventListener('online', syncOfflineQueue);
      window.removeEventListener('density-offline-queue-changed', handleQueueChanged);
    };
  }, []);

  return { status, queuedCount, lastSyncAt, lastError, syncNow: syncOfflineQueue };
}
