import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateTrainingProfileRequestDto } from '../../shared/api/dtos';
import { getTodayCoachInsight } from './api/coachApi';
import { getTrainingProfile, updateTrainingProfile } from './api/profileApi';

export function useCoachInsightQuery() {
  return useQuery({
    queryKey: ['coach-insight', 'today'],
    queryFn: getTodayCoachInsight,
  });
}

export function useTrainingProfileQuery() {
  return useQuery({
    queryKey: ['training-profile'],
    queryFn: getTrainingProfile,
  });
}

export function useUpdateTrainingProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTrainingProfileRequestDto) => updateTrainingProfile(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['training-profile'] });
      void queryClient.invalidateQueries({ queryKey: ['coach-insight'] });
    },
  });
}
