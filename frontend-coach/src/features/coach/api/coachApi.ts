import { apiRequest } from '../../../shared/api/client';
import type { CoachInsightDto } from '../../../shared/api/dtos';

export function getTodayCoachInsight() {
  return apiRequest<CoachInsightDto>('/api/v1/coach/today');
}

export function getSessionCoachInsight(sessionId: string) {
  return apiRequest<CoachInsightDto>(`/api/v1/coach/sessions/${sessionId}`);
}
