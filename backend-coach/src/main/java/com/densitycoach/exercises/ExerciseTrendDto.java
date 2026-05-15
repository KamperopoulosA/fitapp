package com.densitycoach.exercises;

public record ExerciseTrendDto(
    String exerciseId,
    String exerciseName,
    int currentTotalReps,
    int previousTotalReps,
    int currentWeightedReps,
    int previousWeightedReps,
    double completedTargetPercent,
    long failedSets,
    long skippedSets,
    String trendText
) {
}
