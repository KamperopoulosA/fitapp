package com.densitycoach.coach;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import com.densitycoach.nexttargets.NextTargetDecisionSource;

public record AiProgressionAdviceDto(
    UUID id,
    UUID sessionId,
    UUID nextTargetId,
    AiAdviceStatus status,
    NextTargetDecisionSource decisionSource,
    String provider,
    String model,
    String summary,
    String personalizedExplanation,
    List<String> coachingCues,
    List<String> riskFlags,
    String suggestedAdjustment,
    boolean acceptedAdjustment,
    double confidence,
    long latencyMs,
    String error,
    Instant createdAt
) {
  static AiProgressionAdviceDto from(AiProgressionAdviceRecord record) {
    return new AiProgressionAdviceDto(
        record.getId(),
        record.getSessionId(),
        record.getNextTargetId(),
        record.getStatus(),
        record.getDecisionSource(),
        record.getProvider(),
        record.getModel(),
        record.getSummary(),
        record.getPersonalizedExplanation(),
        split(record.getCoachingCues()),
        split(record.getRiskFlags()),
        record.getSuggestedAdjustment(),
        record.isAcceptedAdjustment(),
        record.getConfidence(),
        record.getLatencyMs(),
        record.getError(),
        record.getCreatedAt()
    );
  }

  private static List<String> split(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    return Arrays.stream(value.split("\\n")).filter(line -> !line.isBlank()).toList();
  }
}
