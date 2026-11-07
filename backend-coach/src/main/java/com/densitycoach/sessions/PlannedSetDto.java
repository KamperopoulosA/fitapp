package com.densitycoach.sessions;

import com.densitycoach.templates.TargetUnit;
import java.util.UUID;

public record PlannedSetDto(
    UUID id,
    String exerciseId,
    String exerciseName,
    int setNumber,
    int targetValue,
    TargetUnit targetUnit,
    String exerciseFamily,
    String variationName,
    int variationRank,
    Double defaultLoadKg,
    boolean benchmarkEligible,
    com.densitycoach.training.SetPrescription prescription,
    String setKey,
    Integer targetRir,
    String groupId,
    Integer groupRestSeconds
) {
  static PlannedSetDto from(PlannedSet set) {
    return new PlannedSetDto(
        set.getId(),
        set.getExerciseId(),
        set.getExerciseName(),
        set.getSetNumber(),
        set.getTargetValue(),
        set.getTargetUnit(),
        set.getExerciseFamily(),
        set.getVariationName(),
        set.getVariationRank(),
        set.getDefaultLoadKg(),
        set.isBenchmarkEligible(), set.getPrescription(), set.getSetKey(), set.getTargetRir(), set.getGroupId(), set.getGroupRestSeconds()
    );
  }
}
