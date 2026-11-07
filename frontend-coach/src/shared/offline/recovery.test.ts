import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { SessionDto, SyncMutationDto } from '../api/dtos';
import { commitOfflineChanges, getCachedSession, listOfflineMutations } from './offlineDb';
import { recoverRoutineAsCopy, redactRecovery } from './recovery';
import { setAuthSession } from '../auth/authStorage';

describe('routine conflict recovery', () => {
  beforeEach(() => {
    localStorage.clear(); vi.stubGlobal('indexedDB', new IDBFactory());
    setAuthSession('token', { id: 'owner', role: 'USER', email: 'test@test.com', displayName: 'Tester' });
  });
  it('rewires multiple revisions and their sessions without modifying their performance', async () => {
    const edit = (id: string, revision: string, dependsOn: string[]): SyncMutationDto => ({ clientMutationId: id, operation: 'UPDATE_TEMPLATE', localEntityId: 'routine', schemaVersion: 3, dependsOn,
      body: { name: 'Bench', routineRevisionId: revision, expectedVersion: 4, exercises: [{ entryId: 'bench', name: 'Bench', sets: 2, targetValue: 6, targetUnit: 'REPS' }] } });
    const first = edit('edit1', 'revision1', []); const second = edit('edit2', 'revision2', ['edit1']);
    const start = (n: number): SyncMutationDto => ({ clientMutationId: `start${n}`, operation: 'START_SESSION', localEntityId: `local-${n}`, schemaVersion: 3, dependsOn: [`edit${n}`], body: { templateId: 'routine', routineRevisionId: `revision${n}` } });
    await commitOfflineChanges([1, 2].map(n => ({ store: 'sessions' as const, id: `local-${n}`, value: { id: `local-${n}`, status: 'ACTIVE', templateId: 'routine', templateName: 'Bench', routineRevisionId: `revision${n}`,
      plannedSets: [{ exerciseId: 'bench', targetValue: n * 10 }], setLogs: [{ blockId: 'bench', completedReps: n * 7 }] } as SessionDto })), [first, start(1), second, start(2)]);
    await recoverRoutineAsCopy(first);
    const pending = await listOfflineMutations();
    expect(pending.find(m => m.clientMutationId === 'edit1')).toBeUndefined();
    const copy = pending.find(m => m.operation === 'CREATE_TEMPLATE')!;
    const update = pending.find(m => m.clientMutationId === 'edit2')!;
    expect(update.localEntityId).toBe(copy.localEntityId); expect(update.body?.expectedVersion).toBe(0);
    const a = await getCachedSession('local-1'); const b = await getCachedSession('local-2');
    expect(a?.templateId).toBe(copy.localEntityId); expect(b?.templateId).toBe(copy.localEntityId);
    expect(a?.routineRevisionId).not.toBe(b?.routineRevisionId);
    expect(a?.plannedSets[0].targetValue).toBe(10); expect(b?.setLogs[0].completedReps).toBe(14);
    expect(a?.plannedSets[0].exerciseId).toBe(b?.plannedSets[0].exerciseId);
    expect(pending.find(m => m.clientMutationId === 'start2')?.body?.routineRevisionId).toBe(b?.routineRevisionId);
  });
  it('exports no authentication or unlock secrets', () => {
    expect(redactRecovery({ token: 'secret', credentials: { pinHash: 'secret', salt: 'secret' }, completedReps: 8 })).toEqual({ credentials: {}, completedReps: 8 });
  });
});
