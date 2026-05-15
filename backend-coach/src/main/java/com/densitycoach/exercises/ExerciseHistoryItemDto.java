package com.densitycoach.exercises;

import com.densitycoach.nexttargets.NextTargetClassification;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ExerciseHistoryItemDto(
    UUID sessionId,
    Instant date,
    String templateName,
    String exerciseId,
    String exerciseName,
    String plannedTargetText,
    String completedResultText,
    NextTargetClassification classification,
    String nextTargetText,
    List<String> prLabels,
    boolean benchmarkRecorded
) {
}
