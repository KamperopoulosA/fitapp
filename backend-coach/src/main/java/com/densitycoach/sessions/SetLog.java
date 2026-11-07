package com.densitycoach.sessions;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.time.Instant;
import java.util.UUID;

@Entity
public class SetLog {
  private Integer rir;
  public Integer getRir() { return rir; }
  public void setRir(Integer value) { rir = value; }
  @Id
  private UUID id = UUID.randomUUID();

  @ManyToOne(fetch = FetchType.LAZY)
  private TrainingSession session;

  @ManyToOne(fetch = FetchType.LAZY)
  private PlannedSet plannedSet;

  private int completedReps;
  private String clientRequestId;
  private Double loadKg;
  private String variationName;
  private boolean usedBodyweightFallback;

  @Enumerated(EnumType.STRING)
  private SetLogStatus status;

  private Instant loggedAt = Instant.now();

  protected SetLog() {
  }

  public SetLog(PlannedSet plannedSet, int completedReps, SetLogStatus status) {
    this(plannedSet, completedReps, status, plannedSet.getDefaultLoadKg(), plannedSet.getVariationName(), false);
  }

  public SetLog(
      PlannedSet plannedSet,
      int completedReps,
      SetLogStatus status,
      Double loadKg,
      String variationName,
      boolean usedBodyweightFallback
  ) {
    this.plannedSet = plannedSet;
    this.completedReps = completedReps;
    this.status = status;
    this.loadKg = loadKg;
    this.variationName = variationName;
    this.usedBodyweightFallback = usedBodyweightFallback;
  }

  public SetLog(
      PlannedSet plannedSet,
      int completedReps,
      SetLogStatus status,
      Double loadKg,
      String variationName,
      boolean usedBodyweightFallback,
      String clientRequestId
  ) {
    this(plannedSet, completedReps, status, loadKg, variationName, usedBodyweightFallback);
    this.clientRequestId = clientRequestId;
  }

  void setSession(TrainingSession session) {
    this.session = session;
  }

  public void update(int completedReps, SetLogStatus status) {
    update(completedReps, status, loadKg, variationName, usedBodyweightFallback);
  }

  public void update(int completedReps, SetLogStatus status, Double loadKg, String variationName, boolean usedBodyweightFallback) {
    this.completedReps = completedReps;
    this.status = status;
    this.loadKg = loadKg;
    this.variationName = variationName;
    this.usedBodyweightFallback = usedBodyweightFallback;
  }

  public UUID getId() {
    return id;
  }

  public PlannedSet getPlannedSet() {
    return plannedSet;
  }

  public int getCompletedValue() {
    return completedReps;
  }

  public int getCompletedReps() {
    return completedReps;
  }

  public SetLogStatus getStatus() {
    return status;
  }

  public Instant getLoggedAt() {
    return loggedAt;
  }

  public Double getLoadKg() {
    return loadKg;
  }

  public String getVariationName() {
    return variationName;
  }

  public boolean isUsedBodyweightFallback() {
    return usedBodyweightFallback;
  }

  public String getClientRequestId() {
    return clientRequestId;
  }
}
