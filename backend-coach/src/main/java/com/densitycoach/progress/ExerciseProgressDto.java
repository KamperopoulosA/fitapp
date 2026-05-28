package com.densitycoach.progress;

public record ExerciseProgressDto(
    String exerciseId,
    String exerciseName,
    long sessions,
    int totalCompletedReps,
    int bestSessionReps,
    int latestSessionReps,
    int previousSessionReps,
    int failedSets,
    int skippedSets,
    String latestTargetText,
    String trendText
) {
}
