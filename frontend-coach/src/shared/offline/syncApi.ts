import { apiRequest } from '../api/client';
import type { SyncBatchRequestDto, SyncBatchResultDto, SyncBootstrapDto } from '../api/dtos';

export function getSyncBootstrap() {
  return apiRequest<SyncBootstrapDto>('/api/v1/sync/bootstrap');
}

export function getSyncChanges(syncCursor?: string) {
  const query = syncCursor ? `?since=${encodeURIComponent(syncCursor)}` : '';
  return apiRequest<SyncBootstrapDto>(`/api/v1/sync/changes${query}`);
}

export function postSyncMutations(input: SyncBatchRequestDto) {
  return apiRequest<SyncBatchResultDto>('/api/v1/sync/mutations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
