package com.densitycoach.sessions;

import com.densitycoach.templates.TargetUnit;
import java.time.Instant;
import java.util.UUID;

public record SetLogDto(
    UUID id,
    UUID plannedSetId,
    String blockId,
    String exerciseName,
    int setNumber,
    int plannedValue,
    TargetUnit plannedUnit,
    int completedReps,
    SetLogStatus status,
    Double loadKg,
    String variationName,
    boolean usedBodyweightFallback,
    Instant loggedAt,
    Integer rir
) {
  public static SetLogDto from(SetLog log) {
    var plannedSet = log.getPlannedSet();
    return new SetLogDto(
        log.getId(),
        plannedSet.getId(),
        plannedSet.getExerciseId(),
        plannedSet.getExerciseName(),
        plannedSet.getSetNumber(),
        plannedSet.getTargetValue(),
        plannedSet.getTargetUnit(),
        log.getCompletedValue(),
        log.getStatus(),
        log.getLoadKg(),
        log.getVariationName(),
        log.isUsedBodyweightFallback(),
        log.getLoggedAt(), log.getRir()
    );
  }
}
