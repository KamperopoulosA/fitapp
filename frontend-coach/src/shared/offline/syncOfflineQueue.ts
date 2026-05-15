import { apiRequest } from '../api/client';
import { isDevTrustedAuthSession } from '../auth/authStorage';
import { listOfflineEvents, replaceOfflineEvents, type OfflineWorkoutEvent, type SyncStatus } from './workoutQueue';

type SyncListener = (status: SyncStatus) => void;

const listeners = new Set<SyncListener>();
const SESSION_ID_MAP_KEY = 'densityCoach.offlineSessionIdMap';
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

  const events = listOfflineEvents();
  if (events.length === 0) {
    emitSyncStatus('Synced');
    return;
  }

  syncing = true;
  emitSyncStatus('Syncing');
  const remaining: OfflineWorkoutEvent[] = [];
  const sessionIdMap = restoreSessionIdMap();

  for (let index = 0; index < events.length; index += 1) {
    const event = events[index];
    const path = resolveLocalSessionPath(event.path, sessionIdMap);
    try {
      const response = await apiRequest<{ id?: string }>(path, {
        method: event.method,
        body: JSON.stringify(event.body),
      });
      if (event.mapsLocalSession && event.localSessionId && response.id) {
        sessionIdMap.set(event.localSessionId, response.id);
        persistSessionIdMap(sessionIdMap);
      }
    } catch {
      remaining.push(...events.slice(index));
      break;
    }
  }

  replaceOfflineEvents(remaining);
  emitSyncStatus(remaining.length === 0 ? 'Synced' : 'Sync failed');
  syncing = false;
}

function resolveLocalSessionPath(path: string, sessionIdMap: Map<string, string>) {
  for (const [localSessionId, serverSessionId] of sessionIdMap) {
    path = path.replace(localSessionId, serverSessionId);
  }
  return path;
}

function restoreSessionIdMap() {
  try {
    return new Map<string, string>(JSON.parse(localStorage.getItem(SESSION_ID_MAP_KEY) ?? '[]') as Array<[string, string]>);
  } catch {
    return new Map<string, string>();
  }
}

function persistSessionIdMap(sessionIdMap: Map<string, string>) {
  localStorage.setItem(SESSION_ID_MAP_KEY, JSON.stringify([...sessionIdMap.entries()]));
}
