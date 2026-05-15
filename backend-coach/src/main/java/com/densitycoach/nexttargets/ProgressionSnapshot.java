package com.densitycoach.nexttargets;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Column;
import java.time.Instant;
import java.util.UUID;

@Entity
public class ProgressionSnapshot {
  @Id
  @GeneratedValue
  private UUID id;

  private UUID sessionId;
  private String templateId;
  private String exerciseId;
  @Column(length = 2048)
  private String previousTargetText;
  @Column(length = 2048)
  private String completedResultText;
  private long completedSets;
  private long failedSets;
  private long skippedSets;
  private Integer rpe;
  private String jointStress;
  private String energy;
  private int totalVolume;
  private Integer volumeDelta;

  @Enumerated(EnumType.STRING)
  private NextTargetClassification classification;

  @Enumerated(EnumType.STRING)
  private ProgressionDecision decision;

  @Column(length = 2048)
  private String reason;
  private String rulesetVersion;
  private Instant createdAt = Instant.now();

  protected ProgressionSnapshot() {
  }

  public ProgressionSnapshot(
      UUID sessionId,
      String templateId,
      String exerciseId,
      String previousTargetText,
      String completedResultText,
      long completedSets,
      long failedSets,
      long skippedSets,
      Integer rpe,
      String jointStress,
      String energy,
      int totalVolume,
      Integer volumeDelta,
      NextTargetClassification classification,
      ProgressionDecision decision,
      String reason,
      String rulesetVersion
  ) {
    this.sessionId = sessionId;
    this.templateId = templateId;
    this.exerciseId = exerciseId;
    this.previousTargetText = previousTargetText;
    this.completedResultText = completedResultText;
    this.completedSets = completedSets;
    this.failedSets = failedSets;
    this.skippedSets = skippedSets;
    this.rpe = rpe;
    this.jointStress = jointStress;
    this.energy = energy;
    this.totalVolume = totalVolume;
    this.volumeDelta = volumeDelta;
    this.classification = classification;
    this.decision = decision;
    this.reason = reason;
    this.rulesetVersion = rulesetVersion;
  }

  public UUID getSessionId() {
    return sessionId;
  }

  public String getExerciseId() {
    return exerciseId;
  }

  public ProgressionSnapshotDto toDto() {
    return new ProgressionSnapshotDto(
        sessionId,
        templateId,
        exerciseId,
        previousTargetText,
        completedResultText,
        completedSets,
        failedSets,
        skippedSets,
        rpe,
        jointStress,
        energy,
        totalVolume,
        volumeDelta,
        classification,
        decision,
        reason,
        rulesetVersion
    );
  }
}
