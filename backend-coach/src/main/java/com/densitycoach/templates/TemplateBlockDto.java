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
    boolean benchmarkEligible
) {
  static TemplateBlockDto from(TemplateExercise exercise) {
    return new TemplateBlockDto(
        exercise.getId().toString(),
        exercise.getName(),
        exercise.getDisplayOrder(),
        exercise.getSets(),
        new TemplateTargetDto(exercise.getTargetValue(), exercise.getTargetUnit()),
        exercise.getIntervalLabel(),
        exercise.getExerciseFamily(),
        exercise.getVariationName(),
        exercise.getVariationRank(),
        exercise.getDefaultLoadKg(),
        exercise.isBenchmarkEligible()
    );
  }
}
