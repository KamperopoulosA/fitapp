import { apiRequest } from '../../../shared/api/client';
import type { ExerciseProgressDto, ProgressOverviewDto } from '../../../shared/api/dtos';

export function getProgressOverview() {
  return apiRequest<ProgressOverviewDto>('/api/v1/progress/overview');
}

export function getExerciseProgress(exerciseId: string) {
  return apiRequest<ExerciseProgressDto>(`/api/v1/progress/exercises/${exerciseId}`);
}
