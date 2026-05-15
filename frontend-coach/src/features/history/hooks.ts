import { useQuery } from '@tanstack/react-query';
import { getExerciseHistory, getExerciseTrend, getSessionTimeline, listHistorySessions } from './api/historyApi';

export function useHistorySessionsQuery() {
  return useQuery({
    queryKey: ['sessions', 'history'],
    queryFn: listHistorySessions,
  });
}

export function useExerciseHistoryQuery(exerciseId: string | undefined) {
  return useQuery({
    queryKey: ['exercises', exerciseId, 'history'],
    queryFn: () => getExerciseHistory(exerciseId ?? ''),
    enabled: Boolean(exerciseId),
  });
}

export function useExerciseTrendQuery(exerciseId: string | undefined) {
  return useQuery({
    queryKey: ['exercises', exerciseId, 'trend'],
    queryFn: () => getExerciseTrend(exerciseId ?? ''),
    enabled: Boolean(exerciseId),
  });
}

export function useSessionTimelineQuery(sessionId: string | undefined) {
  return useQuery({
    queryKey: ['sessions', sessionId, 'timeline'],
    queryFn: () => getSessionTimeline(sessionId ?? ''),
    enabled: Boolean(sessionId),
  });
}
