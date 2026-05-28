package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.profile.ExperienceLevel;
import com.densitycoach.profile.ProgressionAggressiveness;
import java.util.UUID;

public record ProgressionAiContext(
    UUID userId,
    UUID sessionId,
    UUID nextTargetId,
    String templateName,
    String targetText,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String deterministicReason,
    String sessionSignals,
    String goal,
    ExperienceLevel experienceLevel,
    int trainingDaysPerWeek,
    int preferredSessionMinutes,
    String equipment,
    String constraintNotes,
    ProgressionAggressiveness progressionAggressiveness
) {
}
