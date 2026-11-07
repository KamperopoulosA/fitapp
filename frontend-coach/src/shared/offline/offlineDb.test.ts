import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import {
  getIdMapRecord,
  listOfflineMutations,
  removeOfflineMutations,
  saveIdMapping,
  saveOfflineMutation,
  commitOfflineChanges,
  getCachedSession,
} from './offlineDb';

describe('offline db', () => {
  beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
  it('rolls back the snapshot and outbox together on a synchronous storage failure', async () => {
    await expect(commitOfflineChanges([{ store: 'sessions', id: 'atomic', value: { status: 'ACTIVE' } }], [{
      clientMutationId: 'uncloneable', operation: 'START_SESSION', body: { unsupported: () => undefined },
    }])).rejects.toThrow();
    expect(await getCachedSession('atomic')).toBeNull();
    expect((await listOfflineMutations()).find(m => m.clientMutationId === 'uncloneable')).toBeUndefined();
  });
  it('refuses a memory-only save when durable storage is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(commitOfflineChanges([{ store: 'sessions', id: 'lost', value: {} }])).rejects.toThrow('Nothing was saved');
  });
  it('persists queued mutations in the durable offline store', async () => {
    await saveOfflineMutation({
      clientMutationId: 'mutation-1',
      operation: 'START_SESSION',
      localEntityId: 'local-session-1',
      body: { templateId: 'pull-a', clientRequestId: 'mutation-1' },
      createdAt: '2026-06-03T10:00:00.000Z',
    });

    const mutations = await listOfflineMutations();

    expect(mutations).toEqual(expect.arrayContaining([
      expect.objectContaining({ clientMutationId: 'mutation-1', operation: 'START_SESSION' }),
    ]));

    await removeOfflineMutations(['mutation-1']);
    expect(await listOfflineMutations()).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ clientMutationId: 'mutation-1' }),
    ]));
  });

  it('stores local to server id mappings for sync replay', async () => {
    await saveIdMapping('local-session-1', 'server-session-1');

    await expect(getIdMapRecord()).resolves.toMatchObject({
      'local-session-1': 'server-session-1',
    });
  });
});
