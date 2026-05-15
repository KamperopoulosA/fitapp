import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { cancelSession, getActiveSession, startSession } from '../active-session/api/sessionsApi';
import { ApiError } from '../../shared/api/client';
import { isDevTrustedAuthSession } from '../../shared/auth/authStorage';
import { createClientRequestId, NetworkError, queueOfflineEvent } from '../../shared/offline/workoutQueue';
import { createOfflineSession } from '../../shared/offline/offlineSessions';
import { createTemplate, getTemplate, listTemplates } from './api/templatesApi';
import type { CreateTemplateInput } from './api/templatesApi';
import type { WorkoutTemplate } from './types';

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
      if (isDevTrustedAuthSession()) {
        const session = createOfflineSession(template, clientRequestId);
        queueOfflineEvent({
          id: clientRequestId,
          method: 'POST',
          path: '/api/v1/sessions',
          body: { templateId: template.id, clientRequestId },
          localSessionId: session.id,
          mapsLocalSession: true,
        });
        return session;
      }
      try {
        return await startSession(template.id, clientRequestId);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          const activeSession = await getActiveSession();
          await cancelSession(activeSession.id);
          return await startSession(template.id, clientRequestId);
        }
        if (!(error instanceof NetworkError)) {
          throw error;
        }
        const session = createOfflineSession(template, clientRequestId);
        queueOfflineEvent({
          id: clientRequestId,
          method: 'POST',
          path: '/api/v1/sessions',
          body: { templateId: template.id, clientRequestId },
          localSessionId: session.id,
          mapsLocalSession: true,
        });
        return session;
      }
    },
    onSuccess: (session) => {
      queryClient.setQueryData(['sessions', session.id], session);
      queryClient.setQueryData(['sessions', 'active'], session);
      navigate(`/sessions/new?sessionId=${session.id}`);
    },
  });
}
