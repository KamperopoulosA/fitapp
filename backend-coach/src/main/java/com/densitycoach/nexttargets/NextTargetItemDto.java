package com.densitycoach.nexttargets;

import java.util.UUID;

public record NextTargetItemDto(
    UUID id,
    String exerciseId,
    String exerciseName,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String targetText,
    String progressionLever,
    String explanation,
    String reason,
    String whyThisTarget,
    String safetyNote,
    Integer benchmarkCooldownDays,
    double confidence,
    int displayOrder,
    ProgressionSnapshotDto snapshot
) {
  public static NextTargetItemDto from(NextTargetItem item) {
    return new NextTargetItemDto(
        item.getId(),
        item.getExerciseId(),
        item.getExerciseName(),
        item.getClassification(),
        item.getDecision(),
        item.getTargetText(),
        item.getProgressionLever(),
        item.getExplanation(),
        item.getReason(),
        item.getWhyThisTarget(),
        item.getSafetyNote(),
        item.getBenchmarkCooldownDays(),
        item.getConfidence(),
        item.getDisplayOrder(),
        null
    );
  }

  public NextTargetItemDto withSnapshot(ProgressionSnapshotDto snapshot) {
    return new NextTargetItemDto(
        id,
        exerciseId,
        exerciseName,
        classification,
        decision,
        targetText,
        progressionLever,
        explanation,
        reason,
        whyThisTarget,
        safetyNote,
        benchmarkCooldownDays,
        confidence,
        displayOrder,
        snapshot
    );
  }
}
