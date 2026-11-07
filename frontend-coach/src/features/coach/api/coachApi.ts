import { apiRequest } from '../../../shared/api/client';
import type { CoachInsightDto } from '../../../shared/api/dtos';
import { accountId } from '../../../shared/offline/accountScope';
import { commitOfflineChanges, getSyncValue } from '../../../shared/offline/offlineDb';
import { NetworkError } from '../../../shared/offline/workoutQueue';

async function insight(path: string, key: string) {
  const owner = accountId();
  try {
    const result = await apiRequest<CoachInsightDto>(path);
    if (owner !== accountId()) throw new Error('Account changed. Retry.');
    await commitOfflineChanges([{ store: 'syncMeta', id: key, value: result }]);
    return result;
  } catch (error) {
    if (!(error instanceof NetworkError)) throw error;
    const cached = await getSyncValue<CoachInsightDto>(key);
    if (!cached || owner !== accountId()) throw error;
    return cached;
  }
}

export function getTodayCoachInsight() {
  return insight('/api/v1/coach/today', 'coach.today');
}

export function getSessionCoachInsight(sessionId: string) {
  return insight(`/api/v1/coach/sessions/${sessionId}`, `coach.session:${sessionId}`);
}
