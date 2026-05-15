const QUEUE_STORAGE_KEY = 'densityCoach.offlineWorkoutQueue';

export type SyncStatus = 'Synced' | 'Saved on device' | 'Syncing' | 'Sync failed' | 'Local dev mode';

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
  events.push({ ...event, createdAt: new Date().toISOString() });
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}

export function replaceOfflineEvents(events: OfflineWorkoutEvent[]) {
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(events));
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}
