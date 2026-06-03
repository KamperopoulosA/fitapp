package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTargetDecisionSource;
import java.util.List;

public record AiProgressionDecisionResult(
    NextTargetDecisionSource source,
    String provider,
    String model,
    List<AiProgressionCandidateSelection> selections,
    String summary,
    String rationale,
    List<String> coachingCues,
    List<String> riskFlags,
    double confidence,
    String error
) {
  public static AiProgressionDecisionResult deterministic(String provider, String model, String summary) {
    return new AiProgressionDecisionResult(
        NextTargetDecisionSource.DETERMINISTIC,
        provider,
        model,
        List.of(),
        summary,
        "Deterministic progression selected because AI decision enhancement is disabled or unavailable.",
        List.of(),
        List.of(),
        1.0,
        null
    );
  }

  public static AiProgressionDecisionResult timeout(String provider, String model, String message) {
    return fallback(NextTargetDecisionSource.AI_TIMEOUT, provider, model, message);
  }

  public static AiProgressionDecisionResult error(String provider, String model, String message) {
    return fallback(NextTargetDecisionSource.AI_ERROR, provider, model, message);
  }

  public static AiProgressionDecisionResult rejected(String provider, String model, String message) {
    return fallback(NextTargetDecisionSource.AI_REJECTED, provider, model, message);
  }

  private static AiProgressionDecisionResult fallback(
      NextTargetDecisionSource source,
      String provider,
      String model,
      String message
  ) {
    return new AiProgressionDecisionResult(
        source,
        provider,
        model,
        List.of(),
        message,
        message,
        List.of(),
        List.of("AI decision fallback"),
        1.0,
        source == NextTargetDecisionSource.AI_REJECTED ? null : message
    );
  }
}
