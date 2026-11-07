import type {
  ExerciseDto,
  HistorySessionDto,
  NextTargetDto,
  ProgressOverviewDto,
  SessionDto,
  SessionSummaryDto,
  SyncMutationDto,
  TemplateDto,
  TrainingProfileDto,
} from '../api/dtos';

import { accountId } from './accountScope';
const DB_NAME = 'densityCoach.offlineDb';
const DB_VERSION = 3;

export type StoreName =
  | 'routineRevisions'
  | 'templates'
  | 'exerciseCatalog'
  | 'trainingProfile'
  | 'sessions'
  | 'summaries'
  | 'history'
  | 'progressOverview'
  | 'mutations'
  | 'idMap'
  | 'syncMeta';

const STORE_NAMES: StoreName[] = [
  'routineRevisions',
  'templates',
  'exerciseCatalog',
  'trainingProfile',
  'sessions',
  'summaries',
  'history',
  'progressOverview',
  'mutations',
  'idMap',
  'syncMeta',
];

type OfflineRecord<T> = {
  id: string;
  value: T;
  updatedAt: string;
};

const memoryFallback = new Map<StoreName, Map<string, OfflineRecord<unknown>>>();

export type OfflineSyncMeta = {
  syncCursor?: string;
  lastSyncAt?: string;
  lastError?: string;
};

export async function commitOfflineChanges(changes: { store: StoreName; id: string; value: unknown }[], mutations: SyncMutationDto[] = [], removeMutations: string[] = []) {
  if (!hasIndexedDb()) throw new Error('Device storage is unavailable. Nothing was saved. Please retry.');
  const owner = accountId();
  const db = await openDb();
  if (owner !== accountId()) { db.close(); throw new Error('Account changed before save. Please retry.'); }
  const stores = [...new Set<StoreName>([...changes.map(c => c.store), 'mutations'])];
  const tx = db.transaction(stores, 'readwrite'); const done = transactionDone(tx, db);
  const updatedAt = new Date().toISOString();
  try {
    for (const change of changes) tx.objectStore(change.store).put({ id: change.id, value: change.value, updatedAt });
    for (const mutation of mutations) tx.objectStore('mutations').put({ id: mutation.clientMutationId,
      value: { ...mutation, ownerUserId: owner, schemaVersion: mutation.schemaVersion ?? 3 }, updatedAt });
    for (const id of removeMutations) tx.objectStore('mutations').delete(id);
  } catch (error) {
    tx.abort();
    await done.catch(() => undefined);
    throw error;
  }
  await done;
  if (owner !== accountId()) throw new Error('Account changed. Your save remains with its original owner.');
  window.dispatchEvent(new Event('density-offline-queue-changed'));
}
export function getCachedSession(id: string) { return getValue<SessionDto>('sessions', id); }
export function listCachedSessions() { return getAllValues<SessionDto>('sessions'); }
export function getRoutineRevision(id: string) { return getValue<TemplateDto>('routineRevisions', id); }
export function getSyncValue<T>(id: string) { return getValue<T>('syncMeta', id); }

export async function saveBootstrapSnapshot(snapshot: {
  supportedMutationVersions?: number[];
  syncCursor: string;
  templates: TemplateDto[];
  exerciseCatalog: ExerciseDto[];
  trainingProfile: TrainingProfileDto;
  latestNextTarget?: NextTargetDto;
  activeSession?: SessionDto;
  recentHistory: HistorySessionDto[];
  progressOverview: ProgressOverviewDto;
}) {
  const owner = accountId();
  const pendingProfile = (await listOfflineMutations()).some(m => m.operation === 'UPDATE_TRAINING_PROFILE');
  const queued = await listOfflineMutations();
  const mappings = await getIdMapRecord();
  const pendingActive = snapshot.activeSession && queued.some(m => m.entityId === snapshot.activeSession?.id || m.localEntityId && mappings[m.localEntityId] === snapshot.activeSession?.id);
  if (owner !== accountId()) throw new Error('Account changed before cache refresh.');
  await Promise.all([
    cacheTemplates(snapshot.templates),
    cacheExerciseCatalog(snapshot.exerciseCatalog),
    pendingProfile ? Promise.resolve() : putValue('trainingProfile', 'current', snapshot.trainingProfile),
    snapshot.latestNextTarget ? putValue('syncMeta', 'latestNextTarget', snapshot.latestNextTarget) : Promise.resolve(),
    snapshot.activeSession && !pendingActive ? putValue('sessions', snapshot.activeSession.id, snapshot.activeSession) : Promise.resolve(),
    replaceStore('history', snapshot.recentHistory.map((item) => [item.sessionId, item] as const)),
    putValue('progressOverview', 'current', snapshot.progressOverview),
    saveSyncMeta({ syncCursor: snapshot.syncCursor, lastSyncAt: new Date().toISOString() }),
    putValue('syncMeta', 'supportedMutationVersions', snapshot.supportedMutationVersions ?? [1, 2]),
  ]);
}

export async function saveSyncMeta(meta: OfflineSyncMeta) {
  const current = await getValue<OfflineSyncMeta>('syncMeta', 'meta');
  await putValue('syncMeta', 'meta', { ...current, ...meta });
}

export function getSyncMeta() {
  return getValue<OfflineSyncMeta>('syncMeta', 'meta');
}

export function saveOfflineMutation(mutation: SyncMutationDto) {
  return putValue('mutations', mutation.clientMutationId, { ...mutation, ownerUserId: mutation.ownerUserId ?? accountId(), schemaVersion: mutation.schemaVersion ?? 2 });
}

export function listOfflineMutations() {
  return getAllValues<SyncMutationDto>('mutations');
}

export async function removeOfflineMutations(ids: string[]) {
  await Promise.all(ids.map((id) => deleteValue('mutations', id)));
}

export function saveIdMapping(localId: string, serverId: string) {
  return putValue('idMap', localId, { localId, serverId });
}

export async function getIdMapRecord() {
  const mappings = await getAllValues<{ localId: string; serverId: string }>('idMap');
  return Object.fromEntries(mappings.map((mapping) => [mapping.localId, mapping.serverId]));
}

export function getCachedTemplates() {
  return getAllValues<TemplateDto>('templates');
}

export async function cacheTemplates(templates: TemplateDto[]) {
  if (hasIndexedDb()) {
    const db = await openDb();
    // Keep the snapshot merge in the same transaction as its reads so a concurrent
    // local save cannot be erased between reading pending drafts and replacing rows.
    const tx = db.transaction(['templates', 'mutations'], 'readwrite');
    const done = transactionDone(tx, db);
    const pending = tx.objectStore('mutations').getAll();
    pending.onsuccess = () => {
      const ids = new Set((pending.result as OfflineRecord<SyncMutationDto>[])
        .filter((item) => item.value.operation === 'CREATE_TEMPLATE' || item.value.operation === 'UPDATE_TEMPLATE')
        .map((item) => item.value.localEntityId));
      const store = tx.objectStore('templates');
      const cached = store.getAll();
      cached.onsuccess = () => {
        const drafts = (cached.result as OfflineRecord<TemplateDto>[]).filter((item) => ids.has(item.id));
        store.clear();
        const updatedAt = new Date().toISOString();
        for (const template of templates) store.put({ id: template.id, value: template, updatedAt });
        for (const draft of drafts) store.put(draft);
      };
    };
    await done;
    return;
  }
  const pending = (await listOfflineMutations()).filter((item) => item.operation === 'CREATE_TEMPLATE' || item.operation === 'UPDATE_TEMPLATE');
  const ids = new Set(pending.map((item) => item.localEntityId));
  const drafts = (await getCachedTemplates()).filter((item) => ids.has(item.id));
  return replaceStore('templates', [...templates, ...drafts].map((template) => [template.id, template] as const));
}

export async function saveOfflineTemplateDraft(template: TemplateDto, mutation: SyncMutationDto) {
  if (!hasIndexedDb()) {
    throw new Error('Offline storage is unavailable. Your routine was not saved.');
  }
  await commitOfflineChanges([{ store: 'templates', id: template.id, value: template },
    ...(template.routineRevisionId ? [{ store: 'routineRevisions' as const, id: template.routineRevisionId, value: template }] : [])], [mutation]);
}

export function getCachedExerciseCatalog() {
  return getAllValues<ExerciseDto>('exerciseCatalog');
}

export async function cacheExerciseCatalog(exercises: ExerciseDto[]) {
  if (!hasIndexedDb()) return replaceStore('exerciseCatalog', exercises.map(e => [e.id, e] as const));
  const db = await openDb(); const tx = db.transaction(['exerciseCatalog', 'mutations'], 'readwrite'); const done = transactionDone(tx, db);
  const pending = tx.objectStore('mutations').getAll();
  pending.onsuccess = () => {
    const ids = new Set((pending.result as OfflineRecord<SyncMutationDto>[]).filter(r => r.value.operation === 'CREATE_EXERCISE' || r.value.operation === 'UPDATE_EXERCISE').map(r => r.value.localEntityId));
    const store = tx.objectStore('exerciseCatalog'); const cached = store.getAll();
    cached.onsuccess = () => {
      const drafts = (cached.result as OfflineRecord<ExerciseDto>[]).filter(r => ids.has(r.id)); store.clear();
      for (const e of exercises) store.put({ id: e.id, value: e, updatedAt: new Date().toISOString() });
      for (const draft of drafts) store.put(draft);
    };
  };
  await done;
}

export function getCachedTrainingProfile() {
  return getValue<TrainingProfileDto>('trainingProfile', 'current');
}

export function cacheTrainingProfile(profile: TrainingProfileDto) {
  return putValue('trainingProfile', 'current', profile);
}

export function getCachedLatestNextTarget() {
  return getValue<NextTargetDto>('syncMeta', 'latestNextTarget');
}

export function cacheLatestNextTarget(target: NextTargetDto) {
  return putValue('syncMeta', 'latestNextTarget', target);
}

export function getCachedActiveSession() {
  return getAllValues<SessionDto>('sessions').then((sessions) => sessions.find((session) => session.status === 'ACTIVE') ?? null);
}

export function saveCachedSession(session: SessionDto) {
  return putValue('sessions', session.id, session);
}

export function getCachedProgressOverview() {
  return getValue<ProgressOverviewDto>('progressOverview', 'current');
}

export function getCachedHistory() {
  return getAllValues<HistorySessionDto>('history');
}

export function cacheHistory(items: HistorySessionDto[]) {
  return replaceStore('history', items.map((item) => [item.sessionId, item] as const));
}

export function cacheProgressOverview(overview: ProgressOverviewDto) {
  return putValue('progressOverview', 'current', overview);
}

export function saveCachedSummary(summary: SessionSummaryDto) {
  return putValue('summaries', summary.sessionId, summary);
}

export function getCachedSummary(sessionId: string) {
  return getValue<SessionSummaryDto>('summaries', sessionId);
}

async function replaceStore<T>(store: StoreName, values: Array<readonly [string, T]>) {
  if (!hasIndexedDb()) {
    memoryStore(store).clear();
    await Promise.all(values.map(([id, value]) => putValue(store, id, value)));
    return;
  }
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  const done = transactionDone(tx, db);
  tx.objectStore(store).clear();
  for (const [id, value] of values) {
    tx.objectStore(store).put({ id, value, updatedAt: new Date().toISOString() });
  }
  await done;
}

async function putValue<T>(store: StoreName, id: string, value: T) {
  const record: OfflineRecord<T> = { id, value, updatedAt: new Date().toISOString() };
  if (!hasIndexedDb()) {
    memoryStore(store).set(id, record as OfflineRecord<unknown>);
    return;
  }
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  const done = transactionDone(tx, db);
  tx.objectStore(store).put(record);
  await done;
}

async function getValue<T>(store: StoreName, id: string): Promise<T | null> {
  if (!hasIndexedDb()) {
    return (memoryStore(store).get(id)?.value as T | undefined) ?? null;
  }
  const db = await openDb();
  const record = await requestToPromise<OfflineRecord<T> | undefined>(db.transaction(store).objectStore(store).get(id));
  db.close();
  return record?.value ?? null;
}

async function getAllValues<T>(store: StoreName): Promise<T[]> {
  if (!hasIndexedDb()) {
    return [...memoryStore(store).values()].map((record) => record.value as T);
  }
  const db = await openDb();
  const records = await requestToPromise<Array<OfflineRecord<T>>>(db.transaction(store).objectStore(store).getAll());
  db.close();
  return records.map((record) => record.value);
}

async function deleteValue(store: StoreName, id: string) {
  if (!hasIndexedDb()) {
    memoryStore(store).delete(id);
    return;
  }
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  const done = transactionDone(tx, db);
  tx.objectStore(store).delete(id);
  await done;
}

function transactionDone(tx: IDBTransaction, db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error('Offline save was interrupted.')); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error('Offline storage failed.')); };
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`${DB_NAME}.account.${accountId()}`, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORE_NAMES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close older app tabs to upgrade offline storage.'));
    request.onsuccess = () => resolve(request.result);
  });
}

function requestToPromise<T = unknown>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

function memoryStore(store: StoreName) {
  const scopedStore = `${accountId()}:${store}` as StoreName;
  if (!memoryFallback.has(scopedStore)) {
    memoryFallback.set(scopedStore, new Map());
  }
  return memoryFallback.get(scopedStore)!;
}
