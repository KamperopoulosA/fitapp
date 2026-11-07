import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getActiveSession, startSession } from '../active-session/api/sessionsApi';
import { ApiError } from '../../shared/api/client';
import { isDevTrustedAuthSession } from '../../shared/auth/authStorage';
import { createClientRequestId, NetworkError } from '../../shared/offline/workoutQueue';
import { createOfflineSession, saveOfflineSession } from '../../shared/offline/offlineSessions';
import { createTemplate, getTemplate, listTemplates } from './api/templatesApi';
import type { CreateTemplateInput } from './api/templatesApi';
import type { WorkoutTemplate } from './types';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';
import { getIdMapRecord, commitOfflineChanges, listOfflineMutations } from '../../shared/offline/offlineDb';

async function startTimedOffline(template: WorkoutTemplate, clientRequestId: string) {
  const session = createOfflineSession(template, clientRequestId, false);
  const pending = await listOfflineMutations();
  await commitOfflineChanges([{ store: 'sessions', id: session.id, value: session }], [{ clientMutationId: clientRequestId,
    operation: 'START_SESSION', localEntityId: session.id, createdAt: session.startedAt,
    dependsOn: pending.filter(m => m.localEntityId === template.id).map(m => m.clientMutationId),
    body: { templateId: template.id, routineRevisionId: template.routineRevisionId, clientRequestId } }]);
  try { saveOfflineSession(session); } catch { /* Durable snapshot is authoritative. */ }
  return session;
}

export function useTemplatesQuery() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: listTemplates,
  });
}

export function useCreateTemplateMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTemplateInput) => createTemplate(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['templates'] });
      void syncOfflineQueue().then(() => queryClient.invalidateQueries({ queryKey: ['templates'] }));
    },
  });
}

export function useTemplateQuery(templateId: string | null) {
  return useQuery({
    queryKey: ['templates', templateId],
    queryFn: () => getTemplate(templateId ?? ''),
    enabled: Boolean(templateId),
  });
}

export function useStartSessionMutation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (template: WorkoutTemplate) => {
      const clientRequestId = createClientRequestId('start-session');
      const mappings = await getIdMapRecord();
      if (isDevTrustedAuthSession() || !navigator.onLine || (template.id.startsWith('local-template-') && !mappings[template.id])) {
        return startTimedOffline(template, clientRequestId);
      }
      try {
        return await startSession(mappings[template.id] ?? template.id, clientRequestId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          return await getActiveSession();
        }
        if (!(error instanceof NetworkError)) {
          throw error;
        }
        return startTimedOffline(template, clientRequestId);
      }
    },
    onSuccess: (session) => {
      queryClient.setQueryData(['sessions', session.id], session);
      queryClient.setQueryData(['sessions', 'active'], session);
      navigate(`/sessions/new?sessionId=${session.id}`);
    },
  });
}
