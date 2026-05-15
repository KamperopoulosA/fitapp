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
    boolean benchmarkEligible
) {
  static TemplateExerciseDto from(TemplateExercise exercise) {
    return new TemplateExerciseDto(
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
