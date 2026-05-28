package com.densitycoach.exercises;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "exercise_catalog")
public class ExerciseCatalogItem {
  @Id
  private String id;
  private String name;
  private String movementFamily;
  private String primaryMuscles;
  private String equipment;

  @Enumerated(EnumType.STRING)
  private ExerciseModality modality;

  @Enumerated(EnumType.STRING)
  private ExerciseDifficulty difficulty;

  private String skillTrackId;
  private String skillTrackName;
  private int skillProgressionOrder;
  private String instructions;
  private boolean bodyweightCapable;
  private boolean loadCapable;
  private String templateHint;

  protected ExerciseCatalogItem() {
  }

  public String getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public String getMovementFamily() {
    return movementFamily;
  }

  public String getPrimaryMuscles() {
    return primaryMuscles;
  }

  public String getEquipment() {
    return equipment;
  }

  public ExerciseModality getModality() {
    return modality;
  }

  public ExerciseDifficulty getDifficulty() {
    return difficulty;
  }

  public String getSkillTrackId() {
    return skillTrackId;
  }

  public String getSkillTrackName() {
    return skillTrackName;
  }

  public int getSkillProgressionOrder() {
    return skillProgressionOrder;
  }

  public String getInstructions() {
    return instructions;
  }

  public boolean isBodyweightCapable() {
    return bodyweightCapable;
  }

  public boolean isLoadCapable() {
    return loadCapable;
  }

  public String getTemplateHint() {
    return templateHint;
  }
}
