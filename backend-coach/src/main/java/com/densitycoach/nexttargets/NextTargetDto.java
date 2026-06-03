package com.densitycoach.nexttargets;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record NextTargetDto(
    UUID id,
    String templateId,
    String templateName,
    String exerciseId,
    String exerciseName,
    NextTargetClassification classification,
    ProgressionDecision decision,
    NextTargetDecisionSource decisionSource,
    String targetText,
    String progressionLever,
    String explanation,
    String reason,
    String whyThisTarget,
    String safetyNote,
    Integer benchmarkCooldownDays,
    double confidence,
    List<NextTargetItemDto> exerciseTargets,
    ProgressionSnapshotDto snapshot,
    UUID generatedFromSessionId,
    Instant createdAt
) {
  public static NextTargetDto from(NextTarget nextTarget) {
    return new NextTargetDto(
        nextTarget.getId(),
        nextTarget.getTemplateId(),
        nextTarget.getTemplateName(),
        nextTarget.getExerciseId(),
        nextTarget.getExerciseName(),
        nextTarget.getClassification(),
        nextTarget.getDecision(),
        nextTarget.getDecisionSource(),
        nextTarget.getTargetText(),
        nextTarget.getProgressionLever(),
        nextTarget.getExplanation(),
        nextTarget.getReason(),
        nextTarget.getWhyThisTarget(),
        nextTarget.getSafetyNote(),
        nextTarget.getBenchmarkCooldownDays(),
        nextTarget.getConfidence(),
        nextTarget.getExerciseTargets().stream().map(NextTargetItemDto::from).toList(),
        null,
        nextTarget.getGeneratedFromSessionId(),
        nextTarget.getCreatedAt()
    );
  }

  public NextTargetDto withSnapshot(ProgressionSnapshotDto snapshot, List<NextTargetItemDto> exerciseTargets) {
    return new NextTargetDto(
        id,
        templateId,
        templateName,
        exerciseId,
        exerciseName,
        classification,
        decision,
        decisionSource,
        targetText,
        progressionLever,
        explanation,
        reason,
        whyThisTarget,
        safetyNote,
        benchmarkCooldownDays,
        confidence,
        exerciseTargets,
        snapshot,
        generatedFromSessionId,
        createdAt
    );
  }
}
