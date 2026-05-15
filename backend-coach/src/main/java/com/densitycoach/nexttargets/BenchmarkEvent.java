package com.densitycoach.nexttargets;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Column;
import java.time.Instant;
import java.util.UUID;

@Entity
public class BenchmarkEvent {
  @Id
  @GeneratedValue
  private UUID id;

  private UUID userId;
  private UUID sessionId;
  private String exerciseId;
  private String exerciseName;
  private String movementFamily;
  private String benchmarkType;
  @Column(length = 2048)
  private String targetText;
  @Column(length = 2048)
  private String resultText;
  private Instant recordedAt;
  private Instant cooldownUntil;

  protected BenchmarkEvent() {
  }

  public BenchmarkEvent(
      UUID userId,
      UUID sessionId,
      String exerciseId,
      String exerciseName,
      String movementFamily,
      String benchmarkType,
      String targetText,
      String resultText,
      Instant recordedAt,
      Instant cooldownUntil
  ) {
    this.userId = userId;
    this.sessionId = sessionId;
    this.exerciseId = exerciseId;
    this.exerciseName = exerciseName;
    this.movementFamily = movementFamily;
    this.benchmarkType = benchmarkType;
    this.targetText = targetText;
    this.resultText = resultText;
    this.recordedAt = recordedAt;
    this.cooldownUntil = cooldownUntil;
  }
}
