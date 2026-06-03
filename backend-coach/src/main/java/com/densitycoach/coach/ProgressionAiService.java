package com.densitycoach.coach;

public interface ProgressionAiService {
  AiProgressionAdviceResult enrich(ProgressionAiContext context);

  default AiProgressionDecisionResult recommend(ProgressionAiDecisionContext context) {
    return AiProgressionDecisionResult.deterministic("disabled", "deterministic-fallback", "AI decision enhancement is not configured.");
  }
}
