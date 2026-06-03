import { apiRequest } from '../../../shared/api/client';
import type { ExerciseProgressDto, ProgressOverviewDto } from '../../../shared/api/dtos';
import { cacheProgressOverview, getCachedProgressOverview } from '../../../shared/offline/offlineDb';
import { NetworkError } from '../../../shared/offline/workoutQueue';

export function getProgressOverview() {
  return apiRequest<ProgressOverviewDto>('/api/v1/progress/overview')
    .then((overview) => {
      void cacheProgressOverview(overview);
      return overview;
    })
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      const cached = await getCachedProgressOverview();
      if (!cached) {
        throw error;
      }
      return cached;
    });
}

export function getExerciseProgress(exerciseId: string) {
  return apiRequest<ExerciseProgressDto>(`/api/v1/progress/exercises/${exerciseId}`);
}
