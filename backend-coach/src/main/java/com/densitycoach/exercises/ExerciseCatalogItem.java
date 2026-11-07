package com.densitycoach.exercises;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "exercise_catalog")
public class ExerciseCatalogItem {
  private java.util.UUID ownerId;
  private boolean archived;
  @jakarta.persistence.Version private Long version;
  public java.util.UUID getOwnerId() { return ownerId; }
  public void setOwnerId(java.util.UUID value) { ownerId = value; }
  public boolean isArchived() { return archived; }
  public long getVersion() { return version == null ? 0 : version; }
  public void updateCustom(CustomExerciseRequest request) {
    name = request.name(); movementFamily = request.movementFamily(); primaryMuscles = request.muscles(); equipment = request.equipment();
    instructions = request.instructions(); bodyweightCapable = request.bodyweightCapable(); loadCapable = request.loadCapable(); archived = request.archived();
    modality = loadCapable ? ExerciseModality.WEIGHTED : ExerciseModality.BODYWEIGHT;
  }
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
  private String templateHint = "";

  protected ExerciseCatalogItem() {
  }

  public static ExerciseCatalogItem gym(String id, String name, String equipment, String muscles, String instructions) {
    var item = new ExerciseCatalogItem(); item.id = id; item.name = name; item.movementFamily = name;
    item.equipment = equipment; item.primaryMuscles = muscles; item.instructions = instructions;
    item.modality = ExerciseModality.WEIGHTED; item.difficulty = ExerciseDifficulty.INTERMEDIATE; item.loadCapable = true;
    return item;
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
