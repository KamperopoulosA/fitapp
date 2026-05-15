package com.densitycoach.summaries;

import com.densitycoach.templates.TargetUnit;

public record BlockSummaryDto(
    String blockId,
    String blockName,
    int plannedSets,
    int loggedSets,
    int plannedValue,
    TargetUnit plannedUnit,
    int completedTotal,
    long completedSets,
    long failedSets,
    long skippedSets
) {
}
