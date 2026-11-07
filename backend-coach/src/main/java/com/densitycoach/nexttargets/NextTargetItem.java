package com.densitycoach.nexttargets;

import jakarta.persistence.Entity;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.util.UUID;

@Entity
public class NextTargetItem {
  @jakarta.persistence.Convert(converter = com.densitycoach.training.SetPlansConverter.class)
  @Column(columnDefinition = "text") private java.util.List<com.densitycoach.training.SetPlan> setPlans = java.util.List.of();
  public java.util.List<com.densitycoach.training.SetPlan> getSetPlans() { return setPlans == null ? java.util.List.of() : setPlans; }
  public void setSetPlans(java.util.List<com.densitycoach.training.SetPlan> value) { setPlans = java.util.List.copyOf(value); }
  @jakarta.persistence.Convert(converter = com.densitycoach.training.PrescriptionConverter.class)
  @Column(columnDefinition = "text")
  private com.densitycoach.training.SetPrescription prescription;
  private Integer targetSets;
  public Integer getTargetSets() { return targetSets; }
  public void setTargetSets(Integer value) { targetSets = value; }
  public com.densitycoach.training.SetPrescription getPrescription() { return prescription; }
  public void setPrescription(com.densitycoach.training.SetPrescription value) { prescription = value; }
  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne(fetch = FetchType.LAZY)
  private NextTarget nextTarget;

  private String exerciseId;
  private String exerciseName;

  @Enumerated(EnumType.STRING)
  private NextTargetClassification classification;

  @Enumerated(EnumType.STRING)
  private ProgressionDecision decision;

  private String targetText;
  private String progressionLever;
  @Column(length = 2048)
  private String explanation;
  @Column(length = 2048)
  private String reason;
  @Column(length = 2048)
  private String whyThisTarget;
  @Column(length = 2048)
  private String safetyNote;
  private Integer benchmarkCooldownDays;
  private double confidence;
  private int displayOrder;

  protected NextTargetItem() {
  }

  public NextTargetItem(
      String exerciseId,
      String exerciseName,
      NextTargetClassification classification,
      ProgressionDecision decision,
      String targetText,
      String progressionLever,
      String explanation,
      String safetyNote,
      double confidence,
      int displayOrder
  ) {
    this.exerciseId = exerciseId;
    this.exerciseName = exerciseName;
    this.classification = classification;
    this.decision = decision;
    this.targetText = targetText;
    this.progressionLever = progressionLever;
    this.explanation = explanation;
    this.reason = explanation;
    this.whyThisTarget = explanation;
    this.safetyNote = safetyNote;
    this.confidence = confidence;
    this.displayOrder = displayOrder;
  }

  void attachTo(NextTarget nextTarget) {
    this.nextTarget = nextTarget;
  }

  public UUID getId() {
    return id;
  }

  public String getExerciseId() {
    return exerciseId;
  }

  public String getExerciseName() {
    return exerciseName;
  }

  public NextTargetClassification getClassification() {
    return classification;
  }

  public ProgressionDecision getDecision() {
    return decision;
  }

  public String getTargetText() {
    return targetText;
  }

  public String getProgressionLever() {
    return progressionLever;
  }

  public String getExplanation() {
    return explanation;
  }

  public String getReason() {
    return reason == null ? explanation : reason;
  }

  public String getWhyThisTarget() {
    return whyThisTarget == null ? getReason() : whyThisTarget;
  }

  public String getSafetyNote() {
    return safetyNote;
  }

  public Integer getBenchmarkCooldownDays() {
    return benchmarkCooldownDays;
  }

  public double getConfidence() {
    return confidence;
  }

  public int getDisplayOrder() {
    return displayOrder;
  }

  public void setTrustDetails(String reason, String whyThisTarget, Integer benchmarkCooldownDays) {
    this.reason = reason;
    this.whyThisTarget = whyThisTarget;
    this.benchmarkCooldownDays = benchmarkCooldownDays;
  }
}
