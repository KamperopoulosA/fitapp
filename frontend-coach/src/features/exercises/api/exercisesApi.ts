import { apiRequest } from '../../../shared/api/client';
import type { ExerciseDifficultyDto, ExerciseDto, ExerciseModalityDto, SkillTrackDto } from '../../../shared/api/dtos';
import { cacheExerciseCatalog, getCachedExerciseCatalog } from '../../../shared/offline/offlineDb';
import { NetworkError } from '../../../shared/offline/workoutQueue';

export type ExerciseFilters = {
  movementFamily?: string;
  modality?: ExerciseModalityDto;
  difficulty?: ExerciseDifficultyDto;
  equipment?: string;
};

export function listExercises(filters: ExerciseFilters = {}) {
  const params = new URLSearchParams();
  if (filters.movementFamily) params.set('movementFamily', filters.movementFamily);
  if (filters.modality) params.set('modality', filters.modality);
  if (filters.difficulty) params.set('difficulty', filters.difficulty);
  if (filters.equipment) params.set('equipment', filters.equipment);
  const query = params.toString();
  return apiRequest<ExerciseDto[]>(`/api/v1/exercises${query ? `?${query}` : ''}`)
    .then((exercises) => {
      if (!query) {
        void cacheExerciseCatalog(exercises);
      }
      return exercises;
    })
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      return filterCachedExercises(await getCachedExerciseCatalog(), filters);
    });
}

export function getExercise(exerciseId: string) {
  return apiRequest<ExerciseDto>(`/api/v1/exercises/${exerciseId}`)
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      const cached = (await getCachedExerciseCatalog()).find((exercise) => exercise.id === exerciseId);
      if (!cached) {
        throw error;
      }
      return cached;
    });
}

export function listSkillTracks() {
  return apiRequest<SkillTrackDto[]>('/api/v1/skills/tracks')
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      return skillTracksFromExercises(await getCachedExerciseCatalog());
    });
}

function filterCachedExercises(exercises: ExerciseDto[], filters: ExerciseFilters) {
  return exercises
    .filter((exercise) => !filters.movementFamily || exercise.movementFamily.toLowerCase().includes(filters.movementFamily.toLowerCase()))
    .filter((exercise) => !filters.modality || exercise.modality === filters.modality)
    .filter((exercise) => !filters.difficulty || exercise.difficulty === filters.difficulty)
    .filter((exercise) => !filters.equipment || exercise.equipment.toLowerCase().includes(filters.equipment.toLowerCase()));
}

function skillTracksFromExercises(exercises: ExerciseDto[]): SkillTrackDto[] {
  const grouped = new Map<string, ExerciseDto[]>();
  for (const exercise of exercises) {
    if (exercise.skillTrackId) {
      grouped.set(exercise.skillTrackId, [...(grouped.get(exercise.skillTrackId) ?? []), exercise]);
    }
  }
  return [...grouped.entries()].map(([id, progressions]) => ({
    id,
    name: progressions[0]?.skillTrackName ?? id,
    focus: progressions[0]?.movementFamily ?? 'Skill',
    progressions: progressions.sort((left, right) => left.skillProgressionOrder - right.skillProgressionOrder),
  }));
}
