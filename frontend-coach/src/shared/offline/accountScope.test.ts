import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { accountStorage } from './accountScope';
import { getIdMapRecord, listOfflineMutations, saveIdMapping, saveOfflineMutation } from './offlineDb';
import { clearAuthSession, setAuthSession } from '../auth/authStorage';
import { saveOfflinePin, verifyOfflinePin } from '../auth/offlineUnlock';
const user = (id: string) => ({ id, email: `${id}@test.com`, role: 'USER' as const, displayName: id });
beforeEach(() => { localStorage.clear(); vi.stubGlobal('indexedDB', new IDBFactory()); });
describe('account isolation', () => {
  it('keeps account A outbox, mappings and sessions inaccessible to B and restores A after logout', async () => {
    setAuthSession('a', user('a'));
    await saveOfflineMutation({ clientMutationId: 'queued-a', operation: 'COMPLETE_SESSION' });
    await saveIdMapping('local-a', 'server-a'); accountStorage.setItem('sessions', 'private-a');
    clearAuthSession(); setAuthSession('b', user('b'));
    expect(await listOfflineMutations()).toEqual([]); expect(await getIdMapRecord()).toEqual({});
    expect(accountStorage.getItem('sessions')).toBeNull();
    clearAuthSession(); setAuthSession('a2', user('a'));
    expect((await listOfflineMutations())[0].ownerUserId).toBe('a');
    expect(await getIdMapRecord()).toEqual({ 'local-a': 'server-a' });
    expect(accountStorage.getItem('sessions')).toBe('private-a');
  });
  it('does not attribute legacy unowned data to the next user', async () => {
    localStorage.setItem('densityCoach.offlineWorkoutQueue', '[{"id":"unknown"}]');
    setAuthSession('b', user('b'));
    expect(accountStorage.getItem('densityCoach.offlineWorkoutQueue')).toBeNull();
    expect(localStorage.getItem('densityCoach.offlineWorkoutQueue')).toContain('unknown');
  });
  it('maintains separate PINs for separate users', async () => {
    await saveOfflinePin(user('a'), '123456'); await saveOfflinePin(user('b'), '654321');
    expect(await verifyOfflinePin('a', '123456')).toEqual({ ok: true });
    expect(await verifyOfflinePin('b', '654321')).toEqual({ ok: true });
    expect((await verifyOfflinePin('a', '654321')).ok).toBe(false);
  });
});
