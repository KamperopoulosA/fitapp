package com.densitycoach.coach;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CoachInsightDto(
    String headline,
    String summary,
    String nextTargetText,
    String profileGoal,
    List<String> coachingCues,
    List<String> riskFlags,
    AiAdviceStatus aiStatus,
    UUID sessionId,
    Instant generatedAt
) {
}
