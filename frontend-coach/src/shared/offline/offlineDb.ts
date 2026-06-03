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

const DB_NAME = 'densityCoach.offlineDb';
const DB_VERSION = 1;

type StoreName =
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

export async function saveBootstrapSnapshot(snapshot: {
  syncCursor: string;
  templates: TemplateDto[];
  exerciseCatalog: ExerciseDto[];
  trainingProfile: TrainingProfileDto;
  latestNextTarget?: NextTargetDto;
  activeSession?: SessionDto;
  recentHistory: HistorySessionDto[];
  progressOverview: ProgressOverviewDto;
}) {
  await Promise.all([
    replaceStore('templates', snapshot.templates.map((template) => [template.id, template] as const)),
    replaceStore('exerciseCatalog', snapshot.exerciseCatalog.map((exercise) => [exercise.id, exercise] as const)),
    putValue('trainingProfile', 'current', snapshot.trainingProfile),
    snapshot.latestNextTarget ? putValue('syncMeta', 'latestNextTarget', snapshot.latestNextTarget) : Promise.resolve(),
    snapshot.activeSession ? putValue('sessions', snapshot.activeSession.id, snapshot.activeSession) : Promise.resolve(),
    replaceStore('history', snapshot.recentHistory.map((item) => [item.sessionId, item] as const)),
    putValue('progressOverview', 'current', snapshot.progressOverview),
    saveSyncMeta({ syncCursor: snapshot.syncCursor, lastSyncAt: new Date().toISOString() }),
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
  return putValue('mutations', mutation.clientMutationId, mutation);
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

export function cacheTemplates(templates: TemplateDto[]) {
  return replaceStore('templates', templates.map((template) => [template.id, template] as const));
}

export function getCachedExerciseCatalog() {
  return getAllValues<ExerciseDto>('exerciseCatalog');
}

export function cacheExerciseCatalog(exercises: ExerciseDto[]) {
  return replaceStore('exerciseCatalog', exercises.map((exercise) => [exercise.id, exercise] as const));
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
  await clearStore(store);
  await Promise.all(values.map(([id, value]) => putValue(store, id, value)));
}

async function putValue<T>(store: StoreName, id: string, value: T) {
  const record: OfflineRecord<T> = { id, value, updatedAt: new Date().toISOString() };
  if (!hasIndexedDb()) {
    memoryStore(store).set(id, record as OfflineRecord<unknown>);
    return;
  }
  const db = await openDb();
  await requestToPromise(db.transaction(store, 'readwrite').objectStore(store).put(record));
}

async function getValue<T>(store: StoreName, id: string): Promise<T | null> {
  if (!hasIndexedDb()) {
    return (memoryStore(store).get(id)?.value as T | undefined) ?? null;
  }
  const db = await openDb();
  const record = await requestToPromise<OfflineRecord<T> | undefined>(db.transaction(store).objectStore(store).get(id));
  return record?.value ?? null;
}

async function getAllValues<T>(store: StoreName): Promise<T[]> {
  if (!hasIndexedDb()) {
    return [...memoryStore(store).values()].map((record) => record.value as T);
  }
  const db = await openDb();
  const records = await requestToPromise<Array<OfflineRecord<T>>>(db.transaction(store).objectStore(store).getAll());
  return records.map((record) => record.value);
}

async function deleteValue(store: StoreName, id: string) {
  if (!hasIndexedDb()) {
    memoryStore(store).delete(id);
    return;
  }
  const db = await openDb();
  await requestToPromise(db.transaction(store, 'readwrite').objectStore(store).delete(id));
}

async function clearStore(store: StoreName) {
  if (!hasIndexedDb()) {
    memoryStore(store).clear();
    return;
  }
  const db = await openDb();
  await requestToPromise(db.transaction(store, 'readwrite').objectStore(store).clear());
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORE_NAMES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };
    request.onerror = () => reject(request.error);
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
  if (!memoryFallback.has(store)) {
    memoryFallback.set(store, new Map());
  }
  return memoryFallback.get(store)!;
}
