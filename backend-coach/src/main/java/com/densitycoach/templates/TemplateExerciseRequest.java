package com.densitycoach.templates;

import com.densitycoach.progression.ProgressionProfile;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TemplateExerciseRequest(
    @NotBlank String name,
    @Min(1) int sets,
    @Min(1) int targetValue,
    @NotNull TargetUnit targetUnit,
    String intervalLabel,
    ProgressionProfile progressionProfile,
    String exerciseFamily,
    String variationName,
    int variationRank,
    Double defaultLoadKg,
    boolean benchmarkEligible
) {
}
