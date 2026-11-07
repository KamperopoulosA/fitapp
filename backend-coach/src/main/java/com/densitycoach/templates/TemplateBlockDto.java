package com.densitycoach.templates;

public record TemplateBlockDto(
    String id,
    String name,
    int order,
    int plannedSets,
    TemplateTargetDto target,
    String intervalLabel,
    String exerciseFamily,
    String variationName,
    int variationRank,
    Double defaultLoadKg,
    boolean benchmarkEligible,
    com.densitycoach.training.SetPrescription prescription,
    int warmupSets,
    java.util.List<com.densitycoach.training.SetPlan> setPlans,
    String groupId,
    Integer groupRestSeconds,
    com.densitycoach.progression.ProgressionProfile progressionProfile
) {
  static TemplateBlockDto from(TemplateExercise exercise) {
    return new TemplateBlockDto(
        exercise.getEntryId(),
        exercise.getName(),
        exercise.getDisplayOrder(),
        exercise.getSets(),
        new TemplateTargetDto(exercise.getTargetValue(), exercise.getTargetUnit()),
        exercise.getIntervalLabel(),
        exercise.getExerciseFamily(),
        exercise.getVariationName(),
        exercise.getVariationRank(),
        exercise.getDefaultLoadKg(),
        exercise.isBenchmarkEligible(), exercise.getPrescription(), exercise.getWarmupSets(), exercise.getSetPlans(), exercise.getGroupId(), exercise.getGroupRestSeconds(), exercise.getProgressionProfile()
    );
  }
}
