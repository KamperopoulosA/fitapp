package com.densitycoach.templates;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import com.densitycoach.progression.ProgressionMode;
import com.densitycoach.progression.SessionIntent;

@Entity
public class WorkoutTemplate {
  private String routineRevisionId;
  @jakarta.persistence.Version private Long version;
  public String getRoutineRevisionId() { return routineRevisionId; }
  public void setRoutineRevisionId(String id) { routineRevisionId = id; }
  public long getVersion() { return version == null ? 0 : version; }
  @Enumerated(EnumType.STRING)
  private com.densitycoach.training.WorkoutMode workoutMode = com.densitycoach.training.WorkoutMode.TIMED;
  @jakarta.persistence.Column(name = "owner_user_id")
  private UUID ownerId;

  public com.densitycoach.training.WorkoutMode getWorkoutMode() { return workoutMode; }
  public void setWorkoutMode(com.densitycoach.training.WorkoutMode mode) { this.workoutMode = mode; }
  public UUID getOwnerId() { return ownerId; }
  public void setOwnerId(UUID ownerId) { this.ownerId = ownerId; }
  @Id
  private String id;
  private String name;

  @Enumerated(EnumType.STRING)
  private TemplateCategory category;

  private String focus;

  @Enumerated(EnumType.STRING)
  private IntervalType intervalType;

  private int estimatedDurationMinutes;
  private int workSeconds;
  private int restSeconds;
  private int displayOrder;
  private boolean enabled = true;
  private boolean customTemplate;
  private String routineFolder = "Strength";
  private String tags = "";
  private String level = "INTERMEDIATE";
  private String equipment = "rings,pull-up bar";

  @Enumerated(EnumType.STRING)
  private ProgressionMode progressionMode = ProgressionMode.VOLUME_FIRST;

  @Enumerated(EnumType.STRING)
  private SessionIntent sessionIntent = SessionIntent.NORMAL;

  @OneToMany(mappedBy = "template", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
  private List<TemplateExercise> exercises = new ArrayList<>();

  protected WorkoutTemplate() {
  }

  public WorkoutTemplate(
      String id,
      String name,
      TemplateCategory category,
      String focus,
      IntervalType intervalType,
      int estimatedDurationMinutes,
      int workSeconds,
      int restSeconds,
      int displayOrder
  ) {
    this.id = id;
    this.name = name;
    this.category = category;
    this.focus = focus;
    this.intervalType = intervalType;
    this.estimatedDurationMinutes = estimatedDurationMinutes;
    this.workSeconds = workSeconds;
    this.restSeconds = restSeconds;
    this.displayOrder = displayOrder;
  }

  public void addExercise(TemplateExercise exercise) {
    exercise.setTemplate(this);
    exercises.add(exercise);
  }

  public void replaceExercises(List<TemplateExercise> nextExercises) {
    exercises.clear();
    nextExercises.forEach(this::addExercise);
  }

  public void updateDetails(
      String name,
      TemplateCategory category,
      String focus,
      IntervalType intervalType,
      int estimatedDurationMinutes,
      int workSeconds,
      int restSeconds,
      ProgressionMode progressionMode,
      SessionIntent sessionIntent
  ) {
    this.name = name;
    this.category = category;
    this.focus = focus;
    this.intervalType = intervalType;
    this.estimatedDurationMinutes = estimatedDurationMinutes;
    this.workSeconds = workSeconds;
    this.restSeconds = restSeconds;
    this.progressionMode = progressionMode == null ? ProgressionMode.VOLUME_FIRST : progressionMode;
    this.sessionIntent = sessionIntent == null ? SessionIntent.NORMAL : sessionIntent;
  }

  public void setProgressionMode(ProgressionMode progressionMode) {
    this.progressionMode = progressionMode == null ? ProgressionMode.VOLUME_FIRST : progressionMode;
  }

  public void markCustom() {
    this.customTemplate = true;
  }

  public void disable() {
    this.enabled = false;
  }

  public String getId() {
    return id;
  }

  public String getName() {
    return name;
  }

  public TemplateCategory getCategory() {
    return category;
  }

  public String getFocus() {
    return focus;
  }

  public IntervalType getIntervalType() {
    return intervalType;
  }

  public int getEstimatedDurationMinutes() {
    return estimatedDurationMinutes;
  }

  public int getWorkSeconds() {
    return workSeconds;
  }

  public int getRestSeconds() {
    return restSeconds;
  }

  public int getDisplayOrder() {
    return displayOrder;
  }

  public boolean isEnabled() {
    return enabled;
  }

  public boolean isCustomTemplate() {
    return customTemplate;
  }

  public String getRoutineFolder() {
    return routineFolder == null || routineFolder.isBlank() ? "Strength" : routineFolder;
  }

  public String getTags() {
    return tags == null ? "" : tags;
  }

  public String getLevel() {
    return level == null || level.isBlank() ? "INTERMEDIATE" : level;
  }

  public String getEquipment() {
    return equipment == null ? "" : equipment;
  }

  public ProgressionMode getProgressionMode() {
    return progressionMode == null ? ProgressionMode.VOLUME_FIRST : progressionMode;
  }

  public SessionIntent getSessionIntent() {
    return sessionIntent == null ? SessionIntent.NORMAL : sessionIntent;
  }

  public List<TemplateExercise> getExercises() {
    return exercises.stream()
        .sorted(Comparator.comparingInt(TemplateExercise::getDisplayOrder))
        .toList();
  }
}
