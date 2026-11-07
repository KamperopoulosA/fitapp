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
  private String entryId;
  private String groupId;
  private Integer groupRestSeconds;
  @jakarta.persistence.Convert(converter = com.densitycoach.training.SetPlansConverter.class)
  @jakarta.persistence.Column(columnDefinition = "text")
  private java.util.List<com.densitycoach.training.SetPlan> setPlans = java.util.List.of();
  public String getEntryId() { return entryId == null ? id.toString() : entryId; }
  public void setEntryId(String value) { entryId = value; }
  public String getGroupId() { return groupId; }
  public Integer getGroupRestSeconds() { return groupRestSeconds; }
  public void setGroup(String value, Integer rest) { groupId = value; groupRestSeconds = rest; }
  public java.util.List<com.densitycoach.training.SetPlan> getSetPlans() { return setPlans == null ? java.util.List.of() : setPlans; }
  public void setSetPlans(java.util.List<com.densitycoach.training.SetPlan> value) { setPlans = value == null ? java.util.List.of() : java.util.List.copyOf(value); }
  @jakarta.persistence.Convert(converter = com.densitycoach.training.PrescriptionConverter.class)
  @jakarta.persistence.Column(columnDefinition = "text")
  private com.densitycoach.training.SetPrescription prescription;
  private int warmupSets;
  public com.densitycoach.training.SetPrescription getPrescription() { return prescription; }
  public void setPrescription(com.densitycoach.training.SetPrescription value) { prescription = value; }
  public int getWarmupSets() { return warmupSets; }
  public void setWarmupSets(int value) { warmupSets = value; }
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
