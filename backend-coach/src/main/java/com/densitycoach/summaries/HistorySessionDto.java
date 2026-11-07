package com.densitycoach.summaries;

import com.densitycoach.nexttargets.NextTargetClassification;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record HistorySessionDto(
    UUID sessionId,
    Instant date,
    String templateName,
    String mainExerciseId,
    String mainExercise,
    String plannedTargetText,
    String completedResultText,
    NextTargetClassification classification,
    String nextTargetText,
    List<String> prLabels,
    boolean benchmarkRecorded,
    com.densitycoach.training.WorkoutMode workoutMode
) {
}
