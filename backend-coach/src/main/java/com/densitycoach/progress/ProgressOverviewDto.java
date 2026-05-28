package com.densitycoach.progress;

import java.util.List;

public record ProgressOverviewDto(
    long completedSessions,
    int completedSets,
    int failedSets,
    int skippedSets,
    int totalCompletedReps,
    double adherencePercent,
    int streakDays,
    String latestClassification,
    String recoveryFlag,
    List<ProgressMetricDto> metrics
) {
}
