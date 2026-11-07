import type { AiAdviceStatusDto } from '../../shared/api/dtos';
export function coachStatusLabel(status?: AiAdviceStatusDto) {
  if (status === 'GENERATED') return 'Personalized insight';
  if (status === 'PENDING') return 'Preparing insight';
  if (status === 'REJECTED' || status === 'ERROR' || status === 'FALLBACK') return 'Standard guidance';
  if (status === 'DISABLED') return 'Training guidance';
  return 'Loading';
}
