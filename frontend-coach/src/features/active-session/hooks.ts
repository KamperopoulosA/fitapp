import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { completeSession, getActiveSession, getSession, logSet, updateSetLog } from './api/sessionsApi';
import type { CompleteSessionInput } from './api/sessionsApi';
import type { SetStatus } from './types';

type LogSetMutationInput = {
  blockId: string;
  setNumber: number;
  completedReps: number;
  status: SetStatus;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback?: boolean;
  clientRequestId?: string;
};

type UpdateSetLogMutationInput = {
  setLogId: string;
  completedReps: number;
  status: SetStatus;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback?: boolean;
  clientRequestId?: string;
};

export function useSessionQuery(sessionId: string | null) {
  return useQuery({
    queryKey: ['sessions', sessionId],
    queryFn: () => getSession(sessionId ?? ''),
    enabled: Boolean(sessionId),
  });
}

export function useActiveSessionQuery(enabled = true) {
  return useQuery({
    queryKey: ['sessions', 'active'],
    queryFn: getActiveSession,
    enabled,
    retry: false,
  });
}

export function useLogSetMutation(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LogSetMutationInput) => logSet(sessionId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] });
    },
  });
}

export function useUpdateSetLogMutation(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateSetLogMutationInput) =>
      updateSetLog(sessionId, input.setLogId, {
        completedReps: input.completedReps,
        status: input.status,
        loadKg: input.loadKg,
        variationName: input.variationName,
        usedBodyweightFallback: input.usedBodyweightFallback,
        clientRequestId: input.clientRequestId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] });
    },
  });
}

export function useCompleteSessionMutation(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CompleteSessionInput) => completeSession(sessionId, input),
    onSuccess: async (summary) => {
      queryClient.setQueryData(['sessions', sessionId, 'summary'], summary);
      await queryClient.cancelQueries({ queryKey: ['sessions', 'active'], exact: true });
      queryClient.setQueryData(['sessions', 'active'], (active: Awaited<ReturnType<typeof getActiveSession>> | null | undefined) =>
        active?.id === sessionId ? null : active);
      void queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] });
    },
  });
}
