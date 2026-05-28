package com.densitycoach.coach;

import java.util.List;

public record AiProgressionAdviceResult(
    AiAdviceStatus status,
    String provider,
    String model,
    String summary,
    String personalizedExplanation,
    List<String> coachingCues,
    List<String> riskFlags,
    String suggestedAdjustment,
    double confidence,
    String error
) {
  static AiProgressionAdviceResult disabled(String provider, String model, String targetText) {
    return new AiProgressionAdviceResult(
        AiAdviceStatus.DISABLED,
        provider,
        model,
        "AI coach is disabled. Deterministic progression is active.",
        "Next target stays based on the rules engine: " + targetText,
        List.of("Log RPE, joint stress, and energy to improve future personalization."),
        List.of(),
        null,
        1.0,
        null
    );
  }

  static AiProgressionAdviceResult fallback(String provider, String model, String message, String targetText) {
    return new AiProgressionAdviceResult(
        AiAdviceStatus.FALLBACK,
        provider,
        model,
        message,
        "Using deterministic progression for this session: " + targetText,
        List.of("Keep the next session inside the generated target."),
        List.of("AI fallback used"),
        null,
        1.0,
        null
    );
  }

  static AiProgressionAdviceResult error(String provider, String model, String message, String targetText) {
    return new AiProgressionAdviceResult(
        AiAdviceStatus.ERROR,
        provider,
        model,
        "AI coach was unavailable.",
        "Deterministic progression remains active: " + targetText,
        List.of("Use the generated next target and retry coach insight later."),
        List.of("AI provider unavailable"),
        null,
        1.0,
        message
    );
  }
}
