import type { SyncMutationDto, SyncMutationOperationDto } from '../api/dtos';
import { saveOfflineMutation } from './offlineDb';
import { accountStorage, accountId } from './accountScope';

const QUEUE_STORAGE_KEY = 'densityCoach.offlineWorkoutQueue';
const pendingWrites = new Set<Promise<void>>();

export type SyncStatus = 'Synced' | 'Saved on device' | 'Syncing' | 'Sync failed' | 'Local dev mode' | 'Conflict' | 'Needs login';

export type OfflineWorkoutEvent = {
  id: string;
  method: 'POST' | 'PATCH';
  path: string;
  body: unknown;
  createdAt: string;
  localSessionId?: string;
  mapsLocalSession?: boolean;
  ownerUserId?: string;
  schemaVersion?: number;
};

export class NetworkError extends Error {
  constructor(message = 'Network unavailable') {
    super(message);
    this.name = 'NetworkError';
  }
}

export function createClientRequestId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function listOfflineEvents(): OfflineWorkoutEvent[] {
  try {
    return JSON.parse(accountStorage.getItem(QUEUE_STORAGE_KEY) ?? '[]') as OfflineWorkoutEvent[];
  } catch {
    return [];
  }
}

export function queueOfflineEvent(event: Omit<OfflineWorkoutEvent, 'createdAt'>) {
  const events = listOfflineEvents();
  const lastTime = events.reduce((latest, item) => Math.max(latest, Date.parse(item.createdAt) || 0), 0);
  const createdAt = new Date(Math.max(Date.now(), lastTime + 1)).toISOString();
  const ownedEvent = { ...event, createdAt, ownerUserId: accountId(), schemaVersion: 2 };
  events.push(ownedEvent);
  accountStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
  const mutation = toSyncMutation(ownedEvent);
  if (mutation) {
    const write = saveOfflineMutation(mutation).catch(() => {
      // The synchronous legacy queue remains available for retry if IndexedDB fails.
    });
    pendingWrites.add(write);
    void write.finally(() => pendingWrites.delete(write));
  }
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}

export async function flushOfflineQueueWrites() {
  await Promise.all([...pendingWrites]);
}

export function replaceOfflineEvents(events: OfflineWorkoutEvent[]) {
  accountStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}

export function offlineEventToSyncMutation(event: OfflineWorkoutEvent): SyncMutationDto | null {
  return toSyncMutation(event);
}

function toSyncMutation(event: OfflineWorkoutEvent): SyncMutationDto | null {
  const operation = operationFor(event);
  if (!operation) {
    return null;
  }
  const sessionId = sessionIdFromPath(event.path);
  const localEntityId = event.localSessionId ?? (sessionId?.startsWith('local-') ? sessionId : undefined);
  const entityId = sessionId && !sessionId.startsWith('local-') ? sessionId : undefined;
  const body = typeof event.body === 'object' && event.body !== null ? { ...(event.body as Record<string, unknown>) } : {};
  if (operation === 'UPDATE_SET') {
    const setLogId = setLogIdFromPath(event.path);
    if (setLogId) {
      body.setLogId = setLogId;
    }
  }
  return {
    clientMutationId: event.id,
    operation,
    localEntityId,
    entityId,
    body,
    createdAt: event.createdAt,
    ownerUserId: event.ownerUserId,
    schemaVersion: event.schemaVersion,
  };
}

function operationFor(event: OfflineWorkoutEvent): SyncMutationOperationDto | null {
  if (event.method === 'POST' && /\/api\/v1\/sessions\/[^/]+\/substitute$/.test(event.path)) return 'SUBSTITUTE_EXERCISE';
  if (event.method === 'POST' && /\/api\/v1\/sessions\/[^/]+\/undo-set$/.test(event.path)) return 'UNDO_SET';
  if (event.method === 'POST' && /\/api\/v1\/sessions\/[^/]+\/planned-sets$/.test(event.path)) return 'APPEND_SET';
  if (event.method === 'POST' && event.path === '/api/v1/sessions') {
    return 'START_SESSION';
  }
  if (event.method === 'POST' && /\/api\/v1\/sessions\/[^/]+\/sets$/.test(event.path)) {
    return 'LOG_SET';
  }
  if (event.method === 'PATCH' && /\/api\/v1\/sessions\/[^/]+\/sets\/[^/]+$/.test(event.path)) {
    return 'UPDATE_SET';
  }
  if (event.method === 'POST' && /\/api\/v1\/sessions\/[^/]+\/complete$/.test(event.path)) {
    return 'COMPLETE_SESSION';
  }
  if (event.method === 'POST' && event.path === '/api/v1/templates') {
    return 'CREATE_TEMPLATE';
  }
  return null;
}

function sessionIdFromPath(path: string) {
  return path.match(/\/api\/v1\/sessions\/([^/]+)/)?.[1];
}

function setLogIdFromPath(path: string) {
  return path.match(/\/sets\/([^/]+)$/)?.[1];
}
