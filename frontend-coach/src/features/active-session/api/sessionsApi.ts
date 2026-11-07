import { apiRequest } from '../../../shared/api/client';
import { createClientRequestId } from '../../../shared/offline/workoutQueue';
import type { EnergyLevelDto, JointStressDto, SessionDto, SessionSummaryDto, SetLogDto } from '../../../shared/api/dtos';
import type { SetStatus } from '../types';
import { commitOfflineChanges, getCachedSession, listOfflineMutations } from '../../../shared/offline/offlineDb';
import { saveOfflineSession } from '../../../shared/offline/offlineSessions';
import { NetworkError } from '../../../shared/offline/workoutQueue';

export function startSession(templateId: string, clientRequestId = createClientRequestId('start-session')) {
  return apiRequest<SessionDto>('/api/v1/sessions', {
    method: 'POST',
    body: JSON.stringify({ templateId, clientRequestId }),
  });
}

export function getActiveSession() {
  return apiRequest<SessionDto>('/api/v1/sessions/active');
}

export async function getSession(sessionId: string) {
  try {
    const session = await apiRequest<SessionDto>(`/api/v1/sessions/${sessionId}`);
    if (session.status === 'ACTIVE') {
      const cached = await getCachedSession(sessionId);
      if (cached?.status === 'CANCELLED' && (await listOfflineMutations()).some(
        mutation => mutation.operation === 'CANCEL_SESSION' && mutation.entityId === sessionId,
      )) return cached;
    }
    await commitOfflineChanges([{ store: 'sessions', id: session.id, value: session }]);
    try { saveOfflineSession(session); } catch { /* Durable snapshot is authoritative. */ }
    return session;
  } catch (error) {
    if (!(error instanceof NetworkError)) throw error;
    const cached = await getCachedSession(sessionId); if (!cached) throw error;
    return cached;
  }
}

export function cancelSession(sessionId: string) {
  return apiRequest<SessionDto>(`/api/v1/sessions/${sessionId}/cancel`, {
    method: 'POST',
  });
}

export function logSet(sessionId: string, input: LogSetInput) {
  return apiRequest<SetLogDto>(`/api/v1/sessions/${sessionId}/sets`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateSetLog(sessionId: string, setLogId: string, input: UpdateSetLogInput) {
  return apiRequest<SetLogDto>(`/api/v1/sessions/${sessionId}/sets/${setLogId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function completeSession(sessionId: string, input: CompleteSessionInput) {
  return apiRequest<SessionSummaryDto>(`/api/v1/sessions/${sessionId}/complete`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

type LogSetInput = {
  blockId: string;
  setNumber: number;
  completedReps: number;
  status: SetStatus;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback?: boolean;
  clientRequestId?: string;
};

type UpdateSetLogInput = {
  completedReps: number;
  status: SetStatus;
  loadKg?: number;
  variationName?: string;
  usedBodyweightFallback?: boolean;
  clientRequestId?: string;
};

export type CompleteSessionInput = {
  rpe?: number;
  jointStress?: JointStressDto;
  energy?: EnergyLevelDto;
  clientRequestId?: string;
};
