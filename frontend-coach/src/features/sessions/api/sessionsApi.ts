import { apiRequest } from '../../../shared/api/client';
import type { SessionSummaryDto } from '../../../shared/api/dtos';
import { isDevTrustedAuthSession } from '../../../shared/auth/authStorage';
import { buildOfflineSummary, getOfflineSession } from '../../../shared/offline/offlineSessions';

export function getSessionSummary(sessionId: string) {
  const offlineSession = getOfflineSession(sessionId);
  if (isDevTrustedAuthSession() && offlineSession) {
    return Promise.resolve(buildOfflineSummary(offlineSession));
  }
  return apiRequest<SessionSummaryDto>(`/api/v1/sessions/${sessionId}/summary`);
}
