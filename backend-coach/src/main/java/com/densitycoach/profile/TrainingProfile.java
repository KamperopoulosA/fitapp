package com.densitycoach.profile;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "training_profile")
public class TrainingProfile {
  @Id
  @GeneratedValue
  private UUID id;
  private UUID userId;
  private String goal = "Build strength-endurance with calisthenics density work";

  @Enumerated(EnumType.STRING)
  private ExperienceLevel experienceLevel = ExperienceLevel.INTERMEDIATE;

  private int trainingDaysPerWeek = 3;
  private int preferredSessionMinutes = 30;
  private String equipment = "rings,pull-up bar,parallel bars";
  private String constraintNotes = "";

  @Enumerated(EnumType.STRING)
  private ProgressionAggressiveness progressionAggressiveness = ProgressionAggressiveness.BALANCED;

  private Instant updatedAt = Instant.now();

  protected TrainingProfile() {
  }

  public TrainingProfile(UUID userId) {
    this.userId = userId;
  }

  public void update(
      String goal,
      ExperienceLevel experienceLevel,
      int trainingDaysPerWeek,
      int preferredSessionMinutes,
      String equipment,
      String constraintNotes,
      ProgressionAggressiveness progressionAggressiveness
  ) {
    this.goal = valueOrDefault(goal, this.goal);
    this.experienceLevel = experienceLevel == null ? this.experienceLevel : experienceLevel;
    this.trainingDaysPerWeek = trainingDaysPerWeek;
    this.preferredSessionMinutes = preferredSessionMinutes;
    this.equipment = valueOrDefault(equipment, "");
    this.constraintNotes = valueOrDefault(constraintNotes, "");
    this.progressionAggressiveness = progressionAggressiveness == null ? ProgressionAggressiveness.BALANCED : progressionAggressiveness;
    this.updatedAt = Instant.now();
  }

  public UUID getId() {
    return id;
  }

  public UUID getUserId() {
    return userId;
  }

  public String getGoal() {
    return goal;
  }

  public ExperienceLevel getExperienceLevel() {
    return experienceLevel;
  }

  public int getTrainingDaysPerWeek() {
    return trainingDaysPerWeek;
  }

  public int getPreferredSessionMinutes() {
    return preferredSessionMinutes;
  }

  public String getEquipment() {
    return equipment;
  }

  public String getConstraintNotes() {
    return constraintNotes;
  }

  public ProgressionAggressiveness getProgressionAggressiveness() {
    return progressionAggressiveness;
  }

  public Instant getUpdatedAt() {
    return updatedAt;
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value.trim();
  }
}
