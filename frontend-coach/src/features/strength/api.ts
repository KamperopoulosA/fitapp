import { apiRequest, ApiError } from '../../shared/api/client';
import type { NextTargetDto, SessionDto, SetPrescription, SyncMutationDto, SyncMutationOperationDto } from '../../shared/api/dtos';
import type { WorkoutTemplate } from '../templates/types';
import { accountId, accountStorage } from '../../shared/offline/accountScope';
import { buildOfflineSummary, createOfflineSession, getOfflineSession, listOfflineSessions, saveOfflineSession } from '../../shared/offline/offlineSessions';
import { commitOfflineChanges, getCachedSession, listCachedSessions, listOfflineMutations } from '../../shared/offline/offlineDb';
import { createClientRequestId, NetworkError } from '../../shared/offline/workoutQueue';

export async function startStrengthSession(template: WorkoutTemplate, target?: NextTargetDto, scheduleOccurrenceId?: string) {
  const local = [...await listCachedSessions(), ...listOfflineSessions()].find(s => s.status === 'ACTIVE');
  if (local) return local;
  try { return await apiRequest<SessionDto>('/api/v1/sessions/active'); }
  catch (error) { if (!(error instanceof NetworkError) && !(error instanceof ApiError && error.status === 404)) throw error; }
  const clientRequestId = createClientRequestId('start-strength');
  const draft = { ...template, exercises: template.exercises.map(e => {
    const candidate = target?.exerciseTargets.find(t => t.exerciseId === e.id && t.prescription && e.prescription && comparisonKey(t.prescription) === comparisonKey(e.prescription));
    const recommended = candidate?.setPlans;
    const warmups = e.setPlans?.filter(p => p.prescription.setRole === 'WARMUP') ?? Array.from({ length: e.warmupSets ?? 0 }, (_, i) => ({
      setKey: `${e.id}:warmup:${i}`, prescription: { ...e.prescription!, setRole: 'WARMUP' as const } }));
    return { ...e, sets: candidate?.targetSets ?? e.sets, prescription: candidate?.prescription ?? e.prescription,
      setPlans: recommended?.length ? [...warmups, ...recommended, ...(e.setPlans?.filter(p => p.prescription.setRole === 'BACKOFF') ?? [])] : e.setPlans };
  }) };
  draft.exercises = draft.exercises.map(e => ({ ...e, defaultLoadKg: e.prescription?.loadKg, target: { ...e.target, value: e.prescription?.repMin ?? e.target.value } }));
  const session = { ...createOfflineSession(draft, clientRequestId, false), scheduleOccurrenceId };
  const pending = await listOfflineMutations();
  await commitOfflineChanges([{ store: 'sessions', id: session.id, value: session }], [{ clientMutationId: clientRequestId,
    operation: 'START_SESSION', localEntityId: session.id, createdAt: session.startedAt,
    dependsOn: pending.filter(m => m.body?.routineRevisionId === template.routineRevisionId && template.routineRevisionId).map(m => m.clientMutationId),
    body: { templateId: template.id, clientRequestId, nextTargetId: target?.id, routineRevisionId: template.routineRevisionId, scheduleOccurrenceId,
      prescriptionOverrides: Object.fromEntries(draft.exercises.filter(e => e.prescription).map(e => [e.id, e.prescription])),
      setPlanOverrides: Object.fromEntries(draft.exercises.filter(e => e.setPlans?.length).map(e => [e.id, e.setPlans])) } }]);
  try { saveOfflineSession(session); } catch { /* Durable IndexedDB snapshot is authoritative. */ }
  return session;
}

export async function loadStrengthSession(id: string) {
  const local = await getCachedSession(id) ?? getOfflineSession(id);
  if (local) return local;
  const result = await apiRequest<SessionDto>(`/api/v1/sessions/${id}`);
  await commitOfflineChanges([{ store: 'sessions', id: result.id, value: result }]);
  try { saveOfflineSession(result); } catch { /* Older routes use this best-effort mirror. */ }
  return result;
}

export async function saveStrengthAction(session: SessionDto, operation: SyncMutationOperationDto,
  body: Record<string, unknown>, additional: { operation: SyncMutationOperationDto; body: Record<string, unknown> }[] = []) {
  const pending = (await listOfflineMutations()).filter(m => m.localEntityId === session.id || m.entityId === session.id);
  const previous = pending.filter(m => !pending.some(other => other.dependsOn?.includes(m.clientMutationId))).map(m => m.clientMutationId);
  const events: SyncMutationDto[] = [];
  for (const action of [...additional, { operation, body }]) {
    const id = createClientRequestId('strength');
    events.push({ clientMutationId: id, operation: action.operation,
      dependsOn: events.length ? [events[events.length - 1].clientMutationId] : previous,
      localEntityId: session.id.startsWith('local-') ? session.id : undefined, entityId: session.id.startsWith('local-') ? undefined : session.id,
      createdAt: session.completedAt ?? new Date().toISOString(), body: { ...action.body, clientRequestId: id } });
  }
  await commitOfflineChanges([{ store: 'sessions', id: session.id, value: session },
    ...(session.status === 'COMPLETED' ? [{ store: 'summaries' as const, id: session.id, value: buildOfflineSummary(session) }] : [])], events);
  try { saveOfflineSession(session); } catch { /* Does not affect the committed save. */ }
  return events[events.length - 1].clientMutationId;
}

export type PreviousSet = { comparisonKey: string; loadKg?: number; reps: number; date: string; setNumber: number; rir?: number };
export function comparisonKey(p: SetPrescription) { return [p.exerciseIdentity, p.equipment, p.grip, p.loadType, p.targetKind].join('|'); }
export async function previousSets(): Promise<PreviousSet[]> {
  const owner = accountId();
  try {
    const history = await apiRequest<PreviousSet[]>('/api/v1/training/history');
    if (owner === accountId()) accountStorage.setItem('strength.history', JSON.stringify(history));
    return history;
  } catch (e) {
    if (!(e instanceof NetworkError)) throw e;
    return JSON.parse(accountStorage.getItem('strength.history') ?? '[]') as PreviousSet[];
  }
}
