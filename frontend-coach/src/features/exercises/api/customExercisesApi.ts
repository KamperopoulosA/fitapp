import type { ExerciseDto } from '../../../shared/api/dtos';
import { accountId } from '../../../shared/offline/accountScope';
import { commitOfflineChanges, listOfflineMutations } from '../../../shared/offline/offlineDb';
import { createClientRequestId } from '../../../shared/offline/workoutQueue';

export type CustomExerciseInput = { id?: string; name: string; movementFamily: string; equipment: string; muscles: string;
  instructions: string; bodyweightCapable: boolean; loadCapable: boolean; archived?: boolean; expectedVersion?: number };
export async function saveCustomExercise(input: CustomExerciseInput, existing?: ExerciseDto) {
  const id = existing?.id ?? input.id ?? `custom:${accountId()}:${crypto.randomUUID()}`;
  const body = { ...input, id, archived: input.archived ?? false, expectedVersion: existing?.version };
  const exercise: ExerciseDto = { id, name: input.name, movementFamily: input.movementFamily, equipment: input.equipment,
    muscles: input.muscles.split(',').map(s => s.trim()).filter(Boolean), instructions: input.instructions,
    bodyweightCapable: input.bodyweightCapable, loadCapable: input.loadCapable, modality: input.loadCapable ? 'WEIGHTED' : 'BODYWEIGHT',
    difficulty: 'INTERMEDIATE', skillProgressionOrder: 0, templateHint: '', custom: true, archived: body.archived, version: existing ? (existing.version ?? 0) + 1 : 0 };
  await commitOfflineChanges([{ store: 'exerciseCatalog', id, value: exercise }], [{ clientMutationId: createClientRequestId('exercise'),
    operation: existing ? 'UPDATE_EXERCISE' : 'CREATE_EXERCISE', localEntityId: id, body, createdAt: new Date().toISOString(),
    dependsOn: (await listOfflineMutations()).filter(m => m.localEntityId === id).map(m => m.clientMutationId) }]);
  return exercise;
}
