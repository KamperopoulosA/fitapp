import { apiRequest } from '../../../shared/api/client';
import type { SessionSummaryDto } from '../../../shared/api/dtos';
import { isDevTrustedAuthSession } from '../../../shared/auth/authStorage';
import { buildOfflineSummary, getOfflineSession } from '../../../shared/offline/offlineSessions';
import { listOfflineEvents, NetworkError } from '../../../shared/offline/workoutQueue';
import { getIdMapRecord, getCachedSummary, getCachedSession, listOfflineMutations } from '../../../shared/offline/offlineDb';

export async function getSessionSummary(sessionId: string) {
  const mappings = await getIdMapRecord();
  const serverId = mappings[sessionId] ?? sessionId;
  const official = await getCachedSummary(serverId);
  if (official) return official;
  const pending = (await listOfflineMutations()).find(m => m.operation === 'COMPLETE_SESSION' && (m.localEntityId === sessionId || m.entityId === sessionId || m.localEntityId && mappings[m.localEntityId] === serverId));
  const offlineSession = await getCachedSession(pending?.localEntityId ?? sessionId) ?? getOfflineSession(sessionId);
  if (pending && offlineSession) return buildOfflineSummary(offlineSession);
  if (offlineSession && shouldShowPendingOfflineSummary(sessionId)) {
    return buildOfflineSummary(offlineSession);
  }
  if (isDevTrustedAuthSession() && offlineSession) {
    return buildOfflineSummary(offlineSession);
  }
  try {
    return await apiRequest<SessionSummaryDto>(`/api/v1/sessions/${serverId}/summary`);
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
