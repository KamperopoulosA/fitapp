import type { SyncMutationDto, SyncMutationOperationDto } from '../api/dtos';
import { saveOfflineMutation } from './offlineDb';

const QUEUE_STORAGE_KEY = 'densityCoach.offlineWorkoutQueue';

export type SyncStatus = 'Synced' | 'Saved on device' | 'Syncing' | 'Sync failed' | 'Local dev mode' | 'Conflict' | 'Needs login';

export type OfflineWorkoutEvent = {
  id: string;
  method: 'POST' | 'PATCH';
  path: string;
  body: unknown;
  createdAt: string;
  localSessionId?: string;
  mapsLocalSession?: boolean;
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
    return JSON.parse(localStorage.getItem(QUEUE_STORAGE_KEY) ?? '[]') as OfflineWorkoutEvent[];
  } catch {
    return [];
  }
}

export function queueOfflineEvent(event: Omit<OfflineWorkoutEvent, 'createdAt'>) {
  const events = listOfflineEvents();
  const createdAt = new Date().toISOString();
  events.push({ ...event, createdAt });
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
  const mutation = toSyncMutation({ ...event, createdAt });
  if (mutation) {
    void saveOfflineMutation(mutation);
  }
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}

export function replaceOfflineEvents(events: OfflineWorkoutEvent[]) {
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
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
  };
}

function operationFor(event: OfflineWorkoutEvent): SyncMutationOperationDto | null {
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
