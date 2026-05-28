import { useQuery } from '@tanstack/react-query';
import type { ExerciseFilters } from './api/exercisesApi';
import { listExercises, listSkillTracks } from './api/exercisesApi';

export function useExercisesQuery(filters: ExerciseFilters) {
  return useQuery({
    queryKey: ['exercises', filters],
    queryFn: () => listExercises(filters),
  });
}

export function useSkillTracksQuery() {
  return useQuery({
    queryKey: ['skill-tracks'],
    queryFn: listSkillTracks,
  });
}
