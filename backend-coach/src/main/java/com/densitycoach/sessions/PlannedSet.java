package com.densitycoach.sessions;

import com.densitycoach.templates.TargetUnit;
import com.densitycoach.progression.ProgressionProfile;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.util.UUID;

@Entity
public class PlannedSet {
  @Id
  @GeneratedValue
  private UUID id;

  @ManyToOne(fetch = FetchType.LAZY)
  private TrainingSession session;

  private String exerciseId;
  private String exerciseName;
  private int sessionOrder;
  private int setNumber;
  private int targetValue;

  @Enumerated(EnumType.STRING)
  private TargetUnit targetUnit;

  @Enumerated(EnumType.STRING)
  private ProgressionProfile progressionProfile = ProgressionProfile.GENERAL;
  private String exerciseFamily;
  private String variationName;
  private int variationRank;
  private Double defaultLoadKg;
  private boolean benchmarkEligible;

  protected PlannedSet() {
  }

  public PlannedSet(
      String exerciseId,
      String exerciseName,
      int sessionOrder,
      int setNumber,
      int targetValue,
      TargetUnit targetUnit
  ) {
    this(exerciseId, exerciseName, sessionOrder, setNumber, targetValue, targetUnit, ProgressionProfile.GENERAL);
  }

  public PlannedSet(
      String exerciseId,
      String exerciseName,
      int sessionOrder,
      int setNumber,
      int targetValue,
      TargetUnit targetUnit,
      ProgressionProfile progressionProfile
  ) {
    this(exerciseId, exerciseName, sessionOrder, setNumber, targetValue, targetUnit, progressionProfile, exerciseName, exerciseName, 0, null, false);
  }

  public PlannedSet(
      String exerciseId,
      String exerciseName,
      int sessionOrder,
      int setNumber,
      int targetValue,
      TargetUnit targetUnit,
      ProgressionProfile progressionProfile,
      String exerciseFamily,
      String variationName,
      int variationRank,
      Double defaultLoadKg,
      boolean benchmarkEligible
  ) {
    this.exerciseId = exerciseId;
    this.exerciseName = exerciseName;
    this.sessionOrder = sessionOrder;
    this.setNumber = setNumber;
    this.targetValue = targetValue;
    this.targetUnit = targetUnit;
    this.progressionProfile = progressionProfile;
    this.exerciseFamily = exerciseFamily;
    this.variationName = variationName;
    this.variationRank = variationRank;
    this.defaultLoadKg = defaultLoadKg;
    this.benchmarkEligible = benchmarkEligible;
  }

  void setSession(TrainingSession session) {
    this.session = session;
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

  public int getSessionOrder() {
    return sessionOrder;
  }

  public int getSetNumber() {
    return setNumber;
  }

  public int getTargetValue() {
    return targetValue;
  }

  public TargetUnit getTargetUnit() {
    return targetUnit;
  }

  public ProgressionProfile getProgressionProfile() {
    return progressionProfile;
  }

  public String getExerciseFamily() {
    return exerciseFamily == null ? exerciseName : exerciseFamily;
  }

  public String getVariationName() {
    return variationName == null ? exerciseName : variationName;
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
