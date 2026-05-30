import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateTrainingProfileRequestDto } from '../../shared/api/dtos';
import { getSessionCoachInsight, getTodayCoachInsight } from './api/coachApi';
import { getTrainingProfile, updateTrainingProfile } from './api/profileApi';
import type { AiAdviceStatusDto } from '../../shared/api/dtos';

export function coachInsightRefetchInterval(aiStatus?: AiAdviceStatusDto) {
  return aiStatus === 'PENDING' ? 3000 : false;
}

export function useCoachInsightQuery() {
  return useQuery({
    queryKey: ['coach-insight', 'today'],
    queryFn: getTodayCoachInsight,
    refetchInterval: (query) => coachInsightRefetchInterval(query.state.data?.aiStatus),
  });
}

export function useSessionCoachInsightQuery(sessionId: string | null) {
  return useQuery({
    queryKey: ['coach-insight', 'session', sessionId],
    queryFn: () => getSessionCoachInsight(sessionId ?? ''),
    enabled: Boolean(sessionId),
    refetchInterval: (query) => coachInsightRefetchInterval(query.state.data?.aiStatus),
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
