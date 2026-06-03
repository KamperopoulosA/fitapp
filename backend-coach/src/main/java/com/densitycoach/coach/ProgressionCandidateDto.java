package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.ProgressionDecision;

public record ProgressionCandidateDto(
    String candidateId,
    String exerciseId,
    String exerciseName,
    String kind,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String targetText,
    String progressionLever,
    String reason
) {
}
