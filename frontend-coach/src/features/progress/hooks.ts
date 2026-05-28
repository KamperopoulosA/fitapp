import { useQuery } from '@tanstack/react-query';
import { getExerciseProgress, getProgressOverview } from './api/progressApi';

export function useProgressOverviewQuery() {
  return useQuery({
    queryKey: ['progress-overview'],
    queryFn: getProgressOverview,
  });
}

export function useExerciseProgressQuery(exerciseId?: string) {
  return useQuery({
    queryKey: ['exercise-progress', exerciseId],
    queryFn: () => getExerciseProgress(exerciseId ?? ''),
    enabled: Boolean(exerciseId),
  });
}
