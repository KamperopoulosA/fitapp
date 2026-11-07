package com.densitycoach.templates;

public record TemplateExerciseDto(
    String id,
    String name,
    int order,
    int sets,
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
    Integer groupRestSeconds
) {
  static TemplateExerciseDto from(TemplateExercise exercise) {
    return new TemplateExerciseDto(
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
        exercise.isBenchmarkEligible(), exercise.getPrescription(), exercise.getWarmupSets(), exercise.getSetPlans(), exercise.getGroupId(), exercise.getGroupRestSeconds()
    );
  }
}
