import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import {
  listOfflineMutations,
  removeOfflineMutations,
  saveOfflineMutation,
} from './offlineDb';
import { subscribeToSyncStatus, syncOfflineQueue, orderOfflineMutations } from './syncOfflineQueue';
import { IDBFactory } from 'fake-indexeddb';

const authApi = vi.hoisted(() => ({
  getMe: vi.fn(),
}));

const syncApi = vi.hoisted(() => ({
  getSyncBootstrap: vi.fn(),
  postSyncMutations: vi.fn(),
}));

vi.mock('../auth/authApi', () => authApi);
vi.mock('./syncApi', () => syncApi);

describe('syncOfflineQueue', () => {
  beforeEach(async () => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    localStorage.clear();
    localStorage.setItem('density.auth.user', JSON.stringify({ id: 'user-1', email: 'user@example.com' }));
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
    const mutationIds = (await listOfflineMutations()).map((mutation) => mutation.clientMutationId);
    await removeOfflineMutations(mutationIds);
  });
  it('drains a new mutation committed during an in-flight replay without waiting for the retry timer', async () => {
    await saveOfflineMutation({ clientMutationId: 'first', operation: 'UPDATE_SETTINGS', body: {} });
    authApi.getMe.mockResolvedValue({ id: 'user-1' });
    syncApi.getSyncBootstrap.mockResolvedValue({ syncCursor: 'cursor', templates: [], exerciseCatalog: [], trainingProfile: {}, recentHistory: [], progressOverview: {} });
    syncApi.postSyncMutations.mockImplementationOnce(async () => {
      await saveOfflineMutation({ clientMutationId: 'late', operation: 'UPDATE_SETTINGS', body: {}, dependsOn: ['first'] });
      return { syncCursor: 'cursor', mappings: [], conflicts: [], results: [{ clientMutationId: 'first', operation: 'UPDATE_SETTINGS', status: 'APPLIED' }] };
    }).mockResolvedValueOnce({ syncCursor: 'cursor', mappings: [], conflicts: [], results: [{ clientMutationId: 'late', operation: 'UPDATE_SETTINGS', status: 'APPLIED' }] });
    await syncOfflineQueue();
    await vi.waitFor(async () => expect(await listOfflineMutations()).toHaveLength(0));
    expect(syncApi.postSyncMutations).toHaveBeenCalledTimes(2);
  });

  it('orders custom creation before session start/log/finish even when IndexedDB key order is reversed', async () => {
    for (const [id, operation] of [['a-finish', 'COMPLETE_SESSION'], ['b-log', 'LOG_SET'], ['z-start', 'START_SESSION'], ['zz-template', 'CREATE_TEMPLATE']] as const) {
      await saveOfflineMutation({ clientMutationId: id, operation, localEntityId: operation === 'CREATE_TEMPLATE' ? 'local-template' : 'local-session', createdAt: '2026-10-01T10:00:00Z' });
    }
    expect(orderOfflineMutations(await listOfflineMutations()).map((item) => item.operation))
      .toEqual(['CREATE_TEMPLATE', 'START_SESSION', 'LOG_SET', 'COMPLETE_SESSION']);
  });

  it('retains failed mutations and never emits Synced for a failed HTTP-200 result', async () => {
    await saveOfflineMutation({ clientMutationId: 'failed-template', operation: 'CREATE_TEMPLATE', body: {} });
    authApi.getMe.mockResolvedValue({ id: 'user-1' });
    syncApi.postSyncMutations.mockResolvedValue({ syncCursor: 'cursor', mappings: [], conflicts: [], results: [
      { clientMutationId: 'failed-template', operation: 'CREATE_TEMPLATE', status: 'FAILED', error: 'Invalid routine' },
    ] });
    const states: string[] = [];
    const unsubscribe = subscribeToSyncStatus((value) => states.push(value));
    await syncOfflineQueue();
    unsubscribe();
    expect(states).toContain('Sync failed');
    expect(states).not.toContain('Synced');
    expect(await listOfflineMutations()).toHaveLength(1);
  });

  it('handles backend failure with an empty queue without an unhandled rejection', async () => {
    syncApi.getSyncBootstrap.mockRejectedValue(new Error('Backend unavailable'));
    const states: string[] = [];
    const unsubscribe = subscribeToSyncStatus((value) => states.push(value));
    await expect(syncOfflineQueue()).resolves.toBeUndefined();
    unsubscribe();
    expect(states).toContain('Sync failed');
  });

  it('validates /me before replaying queued mutations', async () => {
    await saveOfflineMutation({
      clientMutationId: 'mutation-1',
      operation: 'START_SESSION',
      localEntityId: 'local-session-1',
      body: { templateId: 'pull-a' },
      createdAt: '2026-06-03T10:00:00.000Z',
    });
    authApi.getMe.mockResolvedValue({ id: 'user-1', email: 'user@example.com' });
    syncApi.postSyncMutations.mockResolvedValue({
      syncCursor: 'cursor-1',
      results: [{ clientMutationId: 'mutation-1', operation: 'START_SESSION', status: 'APPLIED' }],
      mappings: [],
      conflicts: [{ clientMutationId: 'conflict-1', operation: 'START_SESSION', reason: 'manual review' }],
    });

    await syncOfflineQueue();

    expect(authApi.getMe).toHaveBeenCalledTimes(1);
    expect(syncApi.postSyncMutations).toHaveBeenCalledTimes(1);
    expect(authApi.getMe.mock.invocationCallOrder[0]).toBeLessThan(syncApi.postSyncMutations.mock.invocationCallOrder[0]);
  });

  it('keeps queued mutations and marks sync as needing login when /me returns 401', async () => {
    const statuses: string[] = [];
    const unsubscribe = subscribeToSyncStatus((status) => statuses.push(status));
    await saveOfflineMutation({
      clientMutationId: 'mutation-1',
      operation: 'COMPLETE_SESSION',
      localEntityId: 'local-session-1',
      body: { sessionId: 'local-session-1' },
      createdAt: '2026-06-03T10:00:00.000Z',
    });
    authApi.getMe.mockRejectedValue(new ApiError('Unauthorized', 401));

    await syncOfflineQueue();
    unsubscribe();

    expect(syncApi.postSyncMutations).not.toHaveBeenCalled();
    expect(statuses).toContain('Needs login');
    await expect(listOfflineMutations()).resolves.toEqual(expect.arrayContaining([
      expect.objectContaining({ clientMutationId: 'mutation-1' }),
    ]));
  });
});
