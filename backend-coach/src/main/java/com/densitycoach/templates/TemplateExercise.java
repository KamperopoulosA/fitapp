package com.densitycoach.templates;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import com.densitycoach.progression.ProgressionProfile;
import java.util.UUID;

@Entity
public class TemplateExercise {
  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne(fetch = FetchType.LAZY)
  private WorkoutTemplate template;

  private String name;
  private int displayOrder;
  private int sets;
  private int targetValue;

  @Enumerated(EnumType.STRING)
  private TargetUnit targetUnit;

  private String intervalLabel;
  private String exerciseFamily;
  private String variationName;
  private int variationRank;
  private Double defaultLoadKg;
  private boolean benchmarkEligible;

  @Enumerated(EnumType.STRING)
  private ProgressionProfile progressionProfile = ProgressionProfile.GENERAL;

  protected TemplateExercise() {
  }

  public TemplateExercise(
      String name,
      int displayOrder,
      int sets,
      int targetValue,
      TargetUnit targetUnit,
      String intervalLabel
  ) {
    this(name, displayOrder, sets, targetValue, targetUnit, intervalLabel, ProgressionProfile.GENERAL);
  }

  public TemplateExercise(
      String name,
      int displayOrder,
      int sets,
      int targetValue,
      TargetUnit targetUnit,
      String intervalLabel,
      ProgressionProfile progressionProfile
  ) {
    this(name, displayOrder, sets, targetValue, targetUnit, intervalLabel, progressionProfile, null, null, 0, null, false);
  }

  public TemplateExercise(
      String name,
      int displayOrder,
      int sets,
      int targetValue,
      TargetUnit targetUnit,
      String intervalLabel,
      ProgressionProfile progressionProfile,
      String exerciseFamily,
      String variationName,
      int variationRank,
      Double defaultLoadKg,
      boolean benchmarkEligible
  ) {
    this.name = name;
    this.displayOrder = displayOrder;
    this.sets = sets;
    this.targetValue = targetValue;
    this.targetUnit = targetUnit;
    this.intervalLabel = intervalLabel;
    this.progressionProfile = progressionProfile;
    this.exerciseFamily = exerciseFamily == null ? name : exerciseFamily;
    this.variationName = variationName == null ? name : variationName;
    this.variationRank = variationRank;
    this.defaultLoadKg = defaultLoadKg;
    this.benchmarkEligible = benchmarkEligible;
  }

  void setTemplate(WorkoutTemplate template) {
    this.template = template;
  }

  public UUID getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public int getDisplayOrder() {
    return displayOrder;
  }

  public int getSets() {
    return sets;
  }

  public int getTargetValue() {
    return targetValue;
  }

  public TargetUnit getTargetUnit() {
    return targetUnit;
  }

  public String getIntervalLabel() {
    return intervalLabel;
  }

  public ProgressionProfile getProgressionProfile() {
    return progressionProfile;
  }

  public String getExerciseFamily() {
    return exerciseFamily == null ? name : exerciseFamily;
  }

  public String getVariationName() {
    return variationName == null ? name : variationName;
  }

  public int getVariationRank() {
    return variationRank;
  }

  public Double getDefaultLoadKg() {
    return defaultLoadKg;
  }

  public boolean isBenchmarkEligible() {
    return benchmarkEligible;
  }
}
