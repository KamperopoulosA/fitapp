import { useQuery } from '@tanstack/react-query';
import { getSessionSummary } from './api/sessionsApi';

export function useSessionSummaryQuery(sessionId: string | null) {
  return useQuery({
    queryKey: ['sessions', sessionId, 'summary'],
    queryFn: () => getSessionSummary(sessionId ?? ''),
    enabled: Boolean(sessionId),
  });
}
