import type { NextTargetDecisionSourceDto } from '../../shared/api/dtos';

export function decisionSourceLabel(source: NextTargetDecisionSourceDto) {
  return switchBySource(source, {
    DETERMINISTIC: 'Rules engine',
    AI_ENHANCED: 'AI-enhanced',
    AI_TIMEOUT: 'AI timeout',
    AI_REJECTED: 'Standard recommendation',
    AI_ERROR: 'AI unavailable',
  });
}

export function decisionSourceMessage(source: NextTargetDecisionSourceDto) {
  return switchBySource(source, {
    DETERMINISTIC: 'The deterministic ProgressionEngine produced this target.',
    AI_ENHANCED: 'The AI coach selected a safe bounded candidate from the rules engine options.',
    AI_TIMEOUT: 'The AI coach took too long, so the deterministic target was saved.',
    AI_REJECTED: 'The AI coach output did not pass safety or confidence guardrails, so the deterministic target was saved.',
    AI_ERROR: 'The AI coach was unavailable, so the deterministic target was saved.',
  });
}

function switchBySource<T>(source: NextTargetDecisionSourceDto, values: Record<NextTargetDecisionSourceDto, T>) {
  return values[source] ?? values.DETERMINISTIC;
}
