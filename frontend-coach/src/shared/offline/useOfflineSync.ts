import { useEffect, useState } from 'react';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import { listOfflineEvents, type SyncStatus } from './workoutQueue';
import { subscribeToSyncStatus, syncOfflineQueue } from './syncOfflineQueue';

export function useOfflineSync() {
  const [status, setStatus] = useState<SyncStatus>(() =>
    isDevTrustedAuthSession() ? 'Local dev mode' : listOfflineEvents().length > 0 ? 'Saved on device' : 'Synced',
  );
  const [queuedCount, setQueuedCount] = useState(() => listOfflineEvents().length);

  useEffect(() => {
    const refreshQueue = () => {
      const count = listOfflineEvents().length;
      setQueuedCount(count);
      if (isDevTrustedAuthSession()) {
        setStatus('Local dev mode');
        return;
      }
      if (count > 0) {
        setStatus('Saved on device');
      }
    };
    const unsubscribe = subscribeToSyncStatus(setStatus);
    window.addEventListener('online', syncOfflineQueue);
    window.addEventListener('density-offline-queue-changed', refreshQueue);
    void syncOfflineQueue();

    return () => {
      unsubscribe();
      window.removeEventListener('online', syncOfflineQueue);
      window.removeEventListener('density-offline-queue-changed', refreshQueue);
    };
  }, []);

  return { status, queuedCount, syncNow: syncOfflineQueue };
}
