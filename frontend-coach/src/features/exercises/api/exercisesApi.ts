import { apiRequest } from '../../../shared/api/client';
import type { ExerciseDifficultyDto, ExerciseDto, ExerciseModalityDto, SkillTrackDto } from '../../../shared/api/dtos';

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
  return apiRequest<ExerciseDto[]>(`/api/v1/exercises${query ? `?${query}` : ''}`);
}

export function getExercise(exerciseId: string) {
  return apiRequest<ExerciseDto>(`/api/v1/exercises/${exerciseId}`);
}

export function listSkillTracks() {
  return apiRequest<SkillTrackDto[]>('/api/v1/skills/tracks');
}
