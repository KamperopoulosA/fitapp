import { useQuery } from '@tanstack/react-query';
import { getLatestNextTarget } from './api/nextTargetsApi';

export function useLatestNextTargetQuery() {
  return useQuery({
    queryKey: ['next-targets', 'latest'],
    queryFn: getLatestNextTarget,
    retry: false,
  });
}
