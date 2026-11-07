import { ApiError } from '../api/client';
import { getMe } from '../auth/authApi';
import { accountId } from './accountScope';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import type { SessionDto, SessionSummaryDto, SyncMutationDto } from '../api/dtos';
import {
  getIdMapRecord,
  getSyncMeta,
  listOfflineMutations,
  removeOfflineMutations,
  saveBootstrapSnapshot,
  saveIdMapping,
  saveSyncMeta,
  saveCachedSummary,
  commitOfflineChanges,
  getCachedSession,
  saveCachedSession,
} from './offlineDb';
import { getSyncBootstrap, postSyncMutations } from './syncApi';
import {
  listOfflineEvents,
  offlineEventToSyncMutation,
  replaceOfflineEvents,
  flushOfflineQueueWrites,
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

  syncing = true;
  let drainAgain = false;
  const owner = accountId();
  emitSyncStatus('Syncing');
  try {
    await flushOfflineQueueWrites();
    const mutations = await queuedMutations();
    if (mutations.length === 0) {
      await refreshBootstrapCache();
      emitSyncStatus('Synced');
      return;
    }
    const authenticated = await getMe();
    if (owner !== accountId() || authenticated.id !== owner || mutations.some(m => m.ownerUserId && m.ownerUserId !== owner)) {
      throw new Error('Queue owner does not match the signed-in account. Data was preserved.');
    }
    const result = await postSyncMutations({
      mutations,
      idMap: await getIdMapRecord(),
    });
    if (owner !== accountId()) return;
    for (const mapping of result.mappings) {
      await saveIdMapping(mapping.localId, mapping.serverId);
    }
    for (const item of result.results) {
      if (item.operation === 'CANCEL_SESSION' && item.response && (item.status === 'APPLIED' || item.status === 'DUPLICATE')) {
        await saveCachedSession(item.response as SessionDto);
      }
      if (item.operation === 'COMPLETE_SESSION' && item.response && (item.status === 'APPLIED' || item.status === 'DUPLICATE')) {
        await saveCachedSummary(item.response as SessionSummaryDto);
        const mutation = mutations.find(m => m.clientMutationId === item.clientMutationId);
        const serverId = (item.response as SessionSummaryDto).sessionId;
        const snapshot = await getCachedSession(mutation?.localEntityId ?? mutation?.entityId ?? serverId) ?? await getCachedSession(serverId);
        if (snapshot) await saveCachedSession({ ...snapshot, id: serverId, status: 'COMPLETED' });
      }
    }
    const failures = result.results.filter(item => item.status === 'FAILED' || item.status === 'CONFLICT');
    if (failures.length) await commitOfflineChanges(failures.map(item => ({ store: 'syncMeta' as const, id: `failure:${item.clientMutationId}`, value: item })));
    const removableIds = result.results
      .filter((item) => item.status === 'APPLIED' || item.status === 'DUPLICATE')
      .map((item) => item.clientMutationId);
    await removeOfflineMutations(removableIds);
    removeLegacyEvents(removableIds);
    await saveSyncMeta({ syncCursor: result.syncCursor, lastSyncAt: new Date().toISOString(), lastError: undefined });
    if (result.conflicts.length > 0) {
      await saveSyncMeta({ lastError: result.conflicts[0].message });
      emitSyncStatus('Conflict');
      return;
    }
    const failed = result.results.find((item) => item.status === 'FAILED' || item.status === 'CONFLICT');
    if (failed) {
      await saveSyncMeta({ lastError: failed.error ?? 'Some changes could not be synchronized.' });
      emitSyncStatus(failed.status === 'CONFLICT' ? 'Conflict' : 'Sync failed');
      return;
    }
    await refreshBootstrapCache();
    drainAgain = (await queuedMutations()).length > 0;
    emitSyncStatus(drainAgain ? 'Saved on device' : 'Synced');
    window.dispatchEvent(new Event('density-sync-completed'));
  } catch (error) {
    if (owner !== accountId()) return;
    if (error instanceof ApiError && error.status === 401) {
      emitSyncStatus('Needs login');
      await saveSyncMeta({ lastError: 'Needs login' });
      return;
    }
    emitSyncStatus('Sync failed');
    await saveSyncMeta({ lastError: error instanceof Error ? error.message : 'Sync failed' });
  } finally {
    syncing = false;
    window.dispatchEvent(new Event('density-offline-queue-changed'));
    if (drainAgain && owner === accountId() && navigator.onLine) void syncOfflineQueue();
  }
}

async function queuedMutations() {
  const durableMutations = await listOfflineMutations();
  const legacy = listOfflineEvents()
    .map(offlineEventToSyncMutation)
    .filter((event): event is NonNullable<typeof event> => Boolean(event));
  const merged = new Map([...legacy, ...durableMutations].map((item) => [item.clientMutationId, item]));
  return orderOfflineMutations([...merged.values()]);
}

export function orderOfflineMutations(mutations: SyncMutationDto[]) {
  const ordered = [...mutations].sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
  const templates = ordered.filter((item) => item.operation === 'CREATE_TEMPLATE' || item.operation === 'UPDATE_TEMPLATE')
    .sort((a, b) => (a.operation === 'CREATE_TEMPLATE' ? 0 : 1) - (b.operation === 'CREATE_TEMPLATE' ? 0 : 1));
  const profiles = ordered.filter((item) => item.operation === 'UPDATE_TRAINING_PROFILE' || item.operation === 'UPDATE_SETTINGS');
  const sessions = new Map<string, SyncMutationDto[]>();
  for (const item of ordered) {
    if (item.operation === 'CREATE_TEMPLATE' || item.operation === 'UPDATE_TEMPLATE' || item.operation === 'UPDATE_TRAINING_PROFILE' || item.operation === 'UPDATE_SETTINGS') continue;
    const key = item.entityId ?? item.localEntityId ?? item.clientMutationId;
    sessions.set(key, [...(sessions.get(key) ?? []), item]);
  }
  const rank = (item: SyncMutationDto) => item.operation === 'START_SESSION' ? 0 : ['COMPLETE_SESSION', 'CANCEL_SESSION'].includes(item.operation) ? 2 : 1;
  const legacy = [...templates, ...profiles, ...[...sessions.values()].flatMap((items) => items.sort((a, b) => rank(a) - rank(b)))];
  const result: SyncMutationDto[] = []; const visiting = new Set<string>(); const done = new Set<string>();
  const byId = new Map(mutations.map(m => [m.clientMutationId, m]));
  const visit = (m: SyncMutationDto) => {
    if (done.has(m.clientMutationId)) return;
    if (visiting.has(m.clientMutationId)) throw new Error('Offline dependency cycle. Your changes were preserved.');
    visiting.add(m.clientMutationId);
    for (const id of m.dependsOn ?? []) { const dependency = byId.get(id); if (dependency) visit(dependency); }
    visiting.delete(m.clientMutationId); done.add(m.clientMutationId); result.push(m);
  };
  [...legacy.filter(m => (m.schemaVersion ?? 2) < 3), ...ordered.filter(m => (m.schemaVersion ?? 2) >= 3)].forEach(visit);
  return result;
}

async function refreshBootstrapCache() {
  const meta = await getSyncMeta();
  const snapshot = await getSyncBootstrap();
  await saveBootstrapSnapshot({ ...snapshot, syncCursor: snapshot.syncCursor ?? meta?.syncCursor ?? new Date().toISOString() });
  await saveSyncMeta({ lastError: undefined });
}

function removeLegacyEvents(ids: string[]) {
  if (ids.length === 0) {
    return;
  }
  const removable = new Set(ids);
  replaceOfflineEvents(listOfflineEvents().filter((event) => !removable.has(event.id)));
}
