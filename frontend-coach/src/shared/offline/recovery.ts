import type { SessionDto, SyncMutationDto, TemplateDto } from '../api/dtos';
import { buildOfflineSummary } from './offlineSessions';
import { commitOfflineChanges, getCachedSession, listOfflineMutations, type StoreName } from './offlineDb';
import { orderOfflineMutations } from './syncOfflineQueue';

export async function recoverRoutineAsCopy(failed: SyncMutationDto) {
  if (failed.operation !== 'UPDATE_TEMPLATE' || !Array.isArray(failed.body?.exercises)) throw new Error('This change needs manual review. Export it first.');
  const queue = orderOfflineMutations(await listOfflineMutations());
  const affected = new Set([failed.clientMutationId]);
  for (const m of queue) if (m.dependsOn?.some(id => affected.has(id))) affected.add(m.clientMutationId);
  const oldTemplate = failed.entityId ?? failed.localEntityId;
  const edits = [failed, ...queue.filter(m => m.clientMutationId !== failed.clientMutationId && affected.has(m.clientMutationId) && m.operation === 'UPDATE_TEMPLATE' && (m.entityId ?? m.localEntityId) === oldTemplate)];
  const entries = new Map<string, string>();
  const revisions = new Map<string, string>();
  for (const edit of edits) {
    const rows = edit.body?.exercises as Record<string, unknown>[] | undefined;
    if (!rows || !edit.body?.routineRevisionId || rows.some(r => typeof r.entryId !== 'string')) throw new Error('Legacy revision cannot be recovered automatically. Export it for review.');
    revisions.set(String(edit.body.routineRevisionId), crypto.randomUUID());
    rows.forEach(r => { if (!entries.has(String(r.entryId))) entries.set(String(r.entryId), crypto.randomUUID()); });
  }
  const localId = `local-template-${crypto.randomUUID()}`;
  const revisionMutation = `recover-${crypto.randomUUID()}`;
  const changes: { store: StoreName; id: string; value: unknown }[] = [];
  const mutations: SyncMutationDto[] = [];
  let latestTemplate: TemplateDto | undefined;
  let version = 0;
  for (const mutation of [failed, ...queue.filter(m => m.clientMutationId !== failed.clientMutationId && affected.has(m.clientMutationId))]) {
    const root = mutation.clientMutationId === failed.clientMutationId;
    const isEdit = edits.some(m => m.clientMutationId === mutation.clientMutationId);
    const b = { ...mutation.body };
    if (b.templateId === oldTemplate) b.templateId = localId;
    if (typeof b.routineRevisionId === 'string') b.routineRevisionId = revisions.get(b.routineRevisionId) ?? b.routineRevisionId;
    if (typeof b.blockId === 'string') b.blockId = entries.get(b.blockId) ?? b.blockId;
    for (const key of ['prescriptionOverrides', 'setPlanOverrides']) if (b[key] && typeof b[key] === 'object') b[key] = Object.fromEntries(Object.entries(b[key] as object).map(([id, value]) => [entries.get(id) ?? id, value]));
    if (isEdit) {
      b.name = `${b.name} (recovered)`;
      b.expectedVersion = root ? undefined : version++;
      b.exercises = (b.exercises as Record<string, unknown>[]).map(row => ({ ...row, entryId: entries.get(String(row.entryId)) }));
      b.localExerciseIds = (b.exercises as Record<string, unknown>[]).map(row => row.entryId);
    }
    if (mutation.operation === 'START_SESSION') b.scheduleOccurrenceId = undefined;
    const replacement: SyncMutationDto = { ...mutation, body: b, schemaVersion: 3,
      clientMutationId: root ? revisionMutation : mutation.clientMutationId,
      operation: root ? 'CREATE_TEMPLATE' : mutation.operation,
      entityId: isEdit ? undefined : mutation.entityId, localEntityId: isEdit ? localId : mutation.localEntityId,
      dependsOn: mutation.dependsOn?.map(id => id === failed.clientMutationId ? revisionMutation : id) };
    mutations.push(replacement);
    if (isEdit) {
      const blocks = (b.exercises as Record<string, unknown>[]).map((r, i) => ({ ...r, id: String(r.entryId), order: i + 1,
        plannedSets: Number(r.sets), target: { value: Number(r.targetValue), unit: r.targetUnit } }));
      const template = { ...b, id: localId, version, customTemplate: true, blocks,
        description: b.focus, routineFolder: 'Recovered', tags: ['recovered'], equipment: [], level: 'INTERMEDIATE',
        timing: { workSeconds: b.workSeconds, restSeconds: b.restSeconds }, plannedSets: blocks.reduce((n, row) => n + row.plannedSets, 0),
        plannedTargetText: 'Recovered routine', exercises: blocks } as unknown as TemplateDto;
      latestTemplate = template;
      changes.push({ store: 'routineRevisions', id: String(b.routineRevisionId), value: template });
    }
    if (mutation.operation === 'START_SESSION' && mutation.localEntityId) {
      const session = await getCachedSession(mutation.localEntityId);
      if (session) {
        const next: SessionDto = { ...session, templateId: localId, templateName: session.templateName + ' (recovered)',
          routineRevisionId: revisions.get(session.routineRevisionId ?? '') ?? session.routineRevisionId, scheduleOccurrenceId: undefined,
          plannedSets: session.plannedSets.map(p => ({ ...p, exerciseId: entries.get(p.exerciseId) ?? p.exerciseId })),
          setLogs: session.setLogs.map(l => ({ ...l, blockId: entries.get(l.blockId) ?? l.blockId })) };
        changes.push({ store: 'sessions', id: next.id, value: next });
        if (next.status === 'COMPLETED') changes.push({ store: 'summaries', id: next.id, value: buildOfflineSummary(next) });
      }
    }
  }
  if (latestTemplate) changes.push({ store: 'templates', id: localId, value: latestTemplate });
  await commitOfflineChanges(changes, mutations, [failed.clientMutationId]);
}

export function redactRecovery(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactRecovery);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !/token|authorization|password|secret|pin|salt/i.test(key)).map(([key, item]) => [key, redactRecovery(item)]));
  return value;
}
