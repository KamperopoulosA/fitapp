package com.densitycoach.summaries;

import java.util.List;

public record SessionTotalsDto(
    List<VolumeTotalDto> planned,
    List<VolumeTotalDto> completed,
    int totalPlannedReps,
    int totalCompletedReps,
    long completedSets,
    long failedSets,
    long skippedSets
) {
}
