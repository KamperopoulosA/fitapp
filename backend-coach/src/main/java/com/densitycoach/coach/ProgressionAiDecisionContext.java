package com.densitycoach.coach;

import com.densitycoach.profile.ExperienceLevel;
import com.densitycoach.profile.ProgressionAggressiveness;
import java.util.List;
import java.util.UUID;

public record ProgressionAiDecisionContext(
    UUID userId,
    UUID sessionId,
    String templateName,
    String sessionSignals,
    String recentHistory,
    String exerciseMetadata,
    String goal,
    ExperienceLevel experienceLevel,
    int trainingDaysPerWeek,
    int preferredSessionMinutes,
    String equipment,
    String constraintNotes,
    ProgressionAggressiveness progressionAggressiveness,
    List<ProgressionCandidateDto> candidates
) {
}
