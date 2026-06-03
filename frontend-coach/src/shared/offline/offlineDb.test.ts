import { describe, expect, it } from 'vitest';
import {
  getIdMapRecord,
  listOfflineMutations,
  removeOfflineMutations,
  saveIdMapping,
  saveOfflineMutation,
} from './offlineDb';

describe('offline db', () => {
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
