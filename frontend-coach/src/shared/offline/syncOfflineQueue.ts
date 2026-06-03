import { ApiError } from '../api/client';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import {
  getIdMapRecord,
  getSyncMeta,
  listOfflineMutations,
  removeOfflineMutations,
  saveBootstrapSnapshot,
  saveIdMapping,
  saveSyncMeta,
} from './offlineDb';
import { getSyncBootstrap, postSyncMutations } from './syncApi';
import {
  listOfflineEvents,
  offlineEventToSyncMutation,
  replaceOfflineEvents,
  type SyncStatus,
} from './workoutQueue';

type SyncListener = (status: SyncStatus) => void;

const listeners = new Set<SyncListener>();
let syncing = false;

export function subscribeToSyncStatus(listener: SyncListener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitSyncStatus(status: SyncStatus) {
  listeners.forEach((listener) => listener(status));
}

export async function syncOfflineQueue() {
  if (isDevTrustedAuthSession()) {
    emitSyncStatus('Local dev mode');
    return;
  }
  if (syncing || !navigator.onLine) {
    return;
  }

  const mutations = await queuedMutations();
  if (mutations.length === 0) {
    await refreshBootstrapCache();
    emitSyncStatus('Synced');
    return;
  }

  syncing = true;
  emitSyncStatus('Syncing');
  try {
    const result = await postSyncMutations({
      mutations,
      idMap: await getIdMapRecord(),
    });
    for (const mapping of result.mappings) {
      await saveIdMapping(mapping.localId, mapping.serverId);
    }
    const removableIds = result.results
      .filter((item) => item.status === 'APPLIED' || item.status === 'DUPLICATE')
      .map((item) => item.clientMutationId);
    await removeOfflineMutations(removableIds);
    removeLegacyEvents(removableIds);
    await saveSyncMeta({ syncCursor: result.syncCursor, lastSyncAt: new Date().toISOString(), lastError: undefined });
    if (result.conflicts.length > 0) {
      emitSyncStatus('Conflict');
      return;
    }
    await refreshBootstrapCache();
    emitSyncStatus('Synced');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      emitSyncStatus('Needs login');
      await saveSyncMeta({ lastError: 'Needs login' });
      return;
    }
    emitSyncStatus('Sync failed');
    await saveSyncMeta({ lastError: error instanceof Error ? error.message : 'Sync failed' });
  } finally {
    syncing = false;
  }
}

async function queuedMutations() {
  const durableMutations = await listOfflineMutations();
  if (durableMutations.length > 0) {
    return durableMutations;
  }
  return listOfflineEvents()
    .map(offlineEventToSyncMutation)
    .filter((event): event is NonNullable<typeof event> => Boolean(event));
}

async function refreshBootstrapCache() {
  const meta = await getSyncMeta();
  const snapshot = await getSyncBootstrap();
  await saveBootstrapSnapshot({ ...snapshot, syncCursor: snapshot.syncCursor ?? meta?.syncCursor ?? new Date().toISOString() });
}

function removeLegacyEvents(ids: string[]) {
  if (ids.length === 0) {
    return;
  }
  const removable = new Set(ids);
  replaceOfflineEvents(listOfflineEvents().filter((event) => !removable.has(event.id)));
}
