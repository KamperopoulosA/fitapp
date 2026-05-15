package com.densitycoach.summaries;

import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.ProgressionSnapshotDto;
import com.densitycoach.nexttargets.ProgressionDecision;

public record SessionTimelineBlockDto(
    String exerciseId,
    String exerciseName,
    String plannedTargetText,
    String completedResultText,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String nextTargetText,
    String progressionLever,
    String explanation,
    String whyThisTarget,
    ProgressionSnapshotDto snapshot
) {
}
