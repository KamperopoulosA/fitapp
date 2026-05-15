package com.densitycoach.nexttargets;

import java.util.UUID;

public record ProgressionSnapshotDto(
    UUID sessionId,
    String templateId,
    String exerciseId,
    String previousTargetText,
    String completedResultText,
    long completedSets,
    long failedSets,
    long skippedSets,
    Integer rpe,
    String jointStress,
    String energy,
    int totalVolume,
    Integer volumeDelta,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String reason,
    String rulesetVersion
) {
}
