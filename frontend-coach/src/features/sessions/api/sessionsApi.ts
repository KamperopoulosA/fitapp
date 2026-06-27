import { apiRequest } from '../../../shared/api/client';
import type { SessionSummaryDto } from '../../../shared/api/dtos';
import { isDevTrustedAuthSession } from '../../../shared/auth/authStorage';
import { buildOfflineSummary, getOfflineSession } from '../../../shared/offline/offlineSessions';
import { listOfflineEvents, NetworkError } from '../../../shared/offline/workoutQueue';

export async function getSessionSummary(sessionId: string) {
  const offlineSession = getOfflineSession(sessionId);
  if (offlineSession && shouldShowPendingOfflineSummary(sessionId)) {
    return buildOfflineSummary(offlineSession);
  }
  if (isDevTrustedAuthSession() && offlineSession) {
    return buildOfflineSummary(offlineSession);
  }
  try {
    return await apiRequest<SessionSummaryDto>(`/api/v1/sessions/${sessionId}/summary`);
  } catch (error) {
    if (error instanceof NetworkError && offlineSession?.status === 'COMPLETED') {
      return buildOfflineSummary(offlineSession);
    }
    throw error;
  }
}

function shouldShowPendingOfflineSummary(sessionId: string) {
  return listOfflineEvents().some(
    (event) =>
      event.method === 'POST' &&
      event.path === `/api/v1/sessions/${sessionId}/complete`,
  );
}
