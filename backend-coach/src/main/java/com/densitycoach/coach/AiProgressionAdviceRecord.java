package com.densitycoach.coach;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_progression_advice")
public class AiProgressionAdviceRecord {
  @Id
  @GeneratedValue
  private UUID id;
  private UUID userId;
  private UUID sessionId;
  private UUID nextTargetId;
  private String provider;
  private String model;
  private String contextHash;

  @Enumerated(EnumType.STRING)
  private AiAdviceStatus status;

  @Column(length = 2048)
  private String summary;
  @Column(length = 2048)
  private String personalizedExplanation;
  @Column(length = 2048)
  private String coachingCues;
  @Column(length = 2048)
  private String riskFlags;
  @Column(length = 1024)
  private String suggestedAdjustment;
  private boolean acceptedAdjustment;
  private double confidence;
  private long latencyMs;
  @Column(length = 2048)
  private String error;
  private Instant createdAt = Instant.now();

  protected AiProgressionAdviceRecord() {
  }

  public AiProgressionAdviceRecord(
      UUID userId,
      UUID sessionId,
      UUID nextTargetId,
      String provider,
      String model,
      String contextHash,
      AiAdviceStatus status,
      String summary,
      String personalizedExplanation,
      String coachingCues,
      String riskFlags,
      String suggestedAdjustment,
      boolean acceptedAdjustment,
      double confidence,
      long latencyMs,
      String error
  ) {
    this.userId = userId;
    this.sessionId = sessionId;
    this.nextTargetId = nextTargetId;
    this.provider = provider;
    this.model = model;
    this.contextHash = contextHash;
    this.status = status;
    this.summary = summary;
    this.personalizedExplanation = personalizedExplanation;
    this.coachingCues = coachingCues;
    this.riskFlags = riskFlags;
    this.suggestedAdjustment = suggestedAdjustment;
    this.acceptedAdjustment = acceptedAdjustment;
    this.confidence = confidence;
    this.latencyMs = latencyMs;
    this.error = error;
  }

  public UUID getId() {
    return id;
  }

  public UUID getUserId() {
    return userId;
  }

  public UUID getSessionId() {
    return sessionId;
  }

  public UUID getNextTargetId() {
    return nextTargetId;
  }

  public String getProvider() {
    return provider;
  }

  public String getModel() {
    return model;
  }

  public AiAdviceStatus getStatus() {
    return status;
  }

  public String getSummary() {
    return summary;
  }

  public String getPersonalizedExplanation() {
    return personalizedExplanation;
  }

  public String getCoachingCues() {
    return coachingCues;
  }

  public String getRiskFlags() {
    return riskFlags;
  }

  public String getSuggestedAdjustment() {
    return suggestedAdjustment;
  }

  public boolean isAcceptedAdjustment() {
    return acceptedAdjustment;
  }

  public double getConfidence() {
    return confidence;
  }

  public long getLatencyMs() {
    return latencyMs;
  }

  public String getError() {
    return error;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }
}
