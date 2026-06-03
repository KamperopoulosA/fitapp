package com.densitycoach.nexttargets;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Entity
public class NextTarget {
  @Id
  @GeneratedValue
  private UUID id;

  private String templateId;
  private String templateName;
  private String exerciseId;
  private String exerciseName;

  @Enumerated(EnumType.STRING)
  private NextTargetClassification classification;

  @Enumerated(EnumType.STRING)
  private ProgressionDecision decision;

  @Enumerated(EnumType.STRING)
  private NextTargetDecisionSource decisionSource = NextTargetDecisionSource.DETERMINISTIC;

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
  private UUID userId;
  private UUID generatedFromSessionId;
  private Instant createdAt = Instant.now();

  @OneToMany(mappedBy = "nextTarget", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("displayOrder asc")
  private List<NextTargetItem> exerciseTargets = new ArrayList<>();

  protected NextTarget() {
  }

  public NextTarget(
      String templateId,
      String templateName,
      String exerciseId,
      String exerciseName,
      NextTargetClassification classification,
      ProgressionDecision decision,
      String targetText,
      String progressionLever,
      String explanation,
      String safetyNote,
      double confidence,
      UUID generatedFromSessionId,
      UUID userId
  ) {
    this.templateId = templateId;
    this.templateName = templateName;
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
    this.generatedFromSessionId = generatedFromSessionId;
    this.userId = userId;
  }

  public NextTarget(
      String templateId,
      String templateName,
      String exerciseId,
      String exerciseName,
      NextTargetClassification classification,
      ProgressionDecision decision,
      String targetText,
      String progressionLever,
      String explanation,
      String safetyNote,
      double confidence,
      UUID generatedFromSessionId
  ) {
    this(
        templateId,
        templateName,
        exerciseId,
        exerciseName,
        classification,
        decision,
        targetText,
        progressionLever,
        explanation,
        safetyNote,
        confidence,
        generatedFromSessionId,
        null
    );
  }

  public NextTarget(
      String templateId,
      String templateName,
      String exerciseId,
      String exerciseName,
      NextTargetClassification classification,
      String targetText,
      String progressionLever,
      String explanation,
      double confidence,
      UUID generatedFromSessionId
  ) {
    this(
        templateId,
        templateName,
        exerciseId,
        exerciseName,
        classification,
        classification == NextTargetClassification.NORMAL ? ProgressionDecision.PROGRESS : ProgressionDecision.REPEAT,
        targetText,
        progressionLever,
        explanation,
        null,
        confidence,
        generatedFromSessionId
    );
  }

  public UUID getId() {
    return id;
  }

  public String getTemplateId() {
    return templateId;
  }

  public String getTemplateName() {
    return templateName;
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

  public NextTargetDecisionSource getDecisionSource() {
    return decisionSource == null ? NextTargetDecisionSource.DETERMINISTIC : decisionSource;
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

  public UUID getGeneratedFromSessionId() {
    return generatedFromSessionId;
  }

  public UUID getUserId() {
    return userId;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public List<NextTargetItem> getExerciseTargets() {
    return Collections.unmodifiableList(exerciseTargets);
  }

  public void addExerciseTarget(NextTargetItem item) {
    item.attachTo(this);
    exerciseTargets.add(item);
  }

  public void setTrustDetails(String reason, String whyThisTarget, Integer benchmarkCooldownDays) {
    this.reason = reason;
    this.whyThisTarget = whyThisTarget;
    this.benchmarkCooldownDays = benchmarkCooldownDays;
  }

  public void setDecisionSource(NextTargetDecisionSource decisionSource) {
    this.decisionSource = decisionSource == null ? NextTargetDecisionSource.DETERMINISTIC : decisionSource;
  }
}
