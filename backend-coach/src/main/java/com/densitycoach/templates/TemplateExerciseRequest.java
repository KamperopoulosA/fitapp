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
    boolean benchmarkEligible,
    com.densitycoach.training.SetPrescription prescription,
    @Min(0) @jakarta.validation.constraints.Max(5) int warmupSets,
    String entryId,
    java.util.List<com.densitycoach.training.SetPlan> setPlans,
    String groupId,
    @Min(0) @jakarta.validation.constraints.Max(1800) Integer groupRestSeconds
) {
  public TemplateExerciseRequest(String name, int sets, int targetValue, TargetUnit targetUnit, String intervalLabel,
      ProgressionProfile progressionProfile, String exerciseFamily, String variationName, int variationRank,
      Double defaultLoadKg, boolean benchmarkEligible, com.densitycoach.training.SetPrescription prescription, int warmupSets) {
    this(name, sets, targetValue, targetUnit, intervalLabel, progressionProfile, exerciseFamily, variationName,
        variationRank, defaultLoadKg, benchmarkEligible, prescription, warmupSets, null, null, null, null);
  }
  public TemplateExerciseRequest(String name, int sets, int targetValue, TargetUnit targetUnit, String intervalLabel,
      ProgressionProfile progressionProfile, String exerciseFamily, String variationName, int variationRank,
      Double defaultLoadKg, boolean benchmarkEligible) {
    this(name, sets, targetValue, targetUnit, intervalLabel, progressionProfile, exerciseFamily, variationName,
        variationRank, defaultLoadKg, benchmarkEligible, null, 0);
  }
}
