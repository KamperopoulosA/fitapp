package com.densitycoach.sessions;

import com.densitycoach.templates.IntervalType;
import com.densitycoach.progression.ProgressionMode;
import com.densitycoach.progression.SessionIntent;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "training_sessions")
public class TrainingSession {
  private String routineRevisionId;
  private String scheduleOccurrenceId;
  public String getRoutineRevisionId() { return routineRevisionId; }
  public void setRoutineRevisionId(String id) { routineRevisionId = id; }
  public String getScheduleOccurrenceId() { return scheduleOccurrenceId; }
  public void setScheduleOccurrenceId(String id) { scheduleOccurrenceId = id; }
  @Enumerated(EnumType.STRING)
  private com.densitycoach.training.WorkoutMode workoutMode = com.densitycoach.training.WorkoutMode.TIMED;
  private UUID appliedTargetId;
  public com.densitycoach.training.WorkoutMode getWorkoutMode() { return workoutMode; }
  public void setWorkoutMode(com.densitycoach.training.WorkoutMode value) { workoutMode = value; }
  public UUID getAppliedTargetId() { return appliedTargetId; }
  public void setAppliedTargetId(UUID value) { appliedTargetId = value; }
  public void setStartedAt(Instant value) { startedAt = value; }
  public void setCompletedAt(Instant value) { completedAt = value; }
  @Id
  @GeneratedValue
  private UUID id;

  private String templateId;
  private String templateName;
  private String clientRequestId;
  private UUID userId;

  @Enumerated(EnumType.STRING)
  private IntervalType intervalType;

  @Enumerated(EnumType.STRING)
  private ProgressionMode progressionMode = ProgressionMode.VOLUME_FIRST;

  @Enumerated(EnumType.STRING)
  private SessionIntent sessionIntent = SessionIntent.NORMAL;

  @Enumerated(EnumType.STRING)
  private SessionStatus status = SessionStatus.ACTIVE;

  private Instant startedAt = Instant.now();
  private Instant completedAt;
  private Integer rpe;
  @Enumerated(EnumType.STRING)
  private JointStress jointStress;
  @Enumerated(EnumType.STRING)
  private EnergyLevel energy;
  private String difficulty;
  private String notes;

  @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("sessionOrder ASC")
  private List<PlannedSet> plannedSets = new ArrayList<>();

  @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
  @OrderBy("loggedAt ASC")
  private List<SetLog> setLogs = new ArrayList<>();

  protected TrainingSession() {
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType) {
    this.templateId = templateId;
    this.templateName = templateName;
    this.intervalType = intervalType;
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType, ProgressionMode progressionMode) {
    this(templateId, templateName, intervalType);
    this.progressionMode = progressionMode == null ? ProgressionMode.VOLUME_FIRST : progressionMode;
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType, String clientRequestId) {
    this(templateId, templateName, intervalType);
    this.clientRequestId = clientRequestId;
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType, String clientRequestId, UUID userId) {
    this(templateId, templateName, intervalType, clientRequestId, userId, ProgressionMode.VOLUME_FIRST);
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType, String clientRequestId, UUID userId, ProgressionMode progressionMode) {
    this(templateId, templateName, intervalType, clientRequestId, userId, progressionMode, SessionIntent.NORMAL);
  }

  public TrainingSession(String templateId, String templateName, IntervalType intervalType, String clientRequestId, UUID userId, ProgressionMode progressionMode, SessionIntent sessionIntent) {
    this(templateId, templateName, intervalType, progressionMode);
    this.clientRequestId = clientRequestId;
    this.userId = userId;
    this.sessionIntent = sessionIntent == null ? SessionIntent.NORMAL : sessionIntent;
  }

  public void addPlannedSet(PlannedSet plannedSet) {
    plannedSet.setSession(this);
    plannedSets.add(plannedSet);
  }

  public void addSetLog(SetLog setLog) {
    setLog.setSession(this);
    setLogs.add(setLog);
  }

  public void complete(Integer rpe, JointStress jointStress, EnergyLevel energy, String difficulty, String notes) {
    this.status = SessionStatus.COMPLETED;
    this.completedAt = Instant.now();
    this.rpe = rpe;
    this.jointStress = jointStress;
    this.energy = energy;
    this.difficulty = difficulty;
    this.notes = notes;
  }

  public void complete(Integer rpe, JointStress jointStress, String difficulty, String notes) {
    complete(rpe, jointStress, null, difficulty, notes);
  }

  public void complete(Integer rpe, String difficulty, String notes) {
    complete(rpe, null, difficulty, notes);
  }

  public void cancel() {
    this.status = SessionStatus.CANCELLED;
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

  public String getClientRequestId() {
    return clientRequestId;
  }

  public UUID getUserId() {
    return userId;
  }

  public IntervalType getIntervalType() {
    return intervalType;
  }

  public ProgressionMode getProgressionMode() {
    return progressionMode == null ? ProgressionMode.VOLUME_FIRST : progressionMode;
  }

  public SessionIntent getSessionIntent() {
    return sessionIntent == null ? SessionIntent.NORMAL : sessionIntent;
  }

  public SessionStatus getStatus() {
    return status;
  }

  public Instant getStartedAt() {
    return startedAt;
  }

  public Instant getCompletedAt() {
    return completedAt;
  }

  public Integer getRpe() {
    return rpe;
  }

  public String getDifficulty() {
    return difficulty;
  }

  public JointStress getJointStress() {
    return jointStress;
  }

  public EnergyLevel getEnergy() {
    return energy;
  }

  public String getNotes() {
    return notes;
  }

  public List<PlannedSet> getPlannedSets() {
    return plannedSets;
  }

  public List<SetLog> getSetLogs() {
    return setLogs;
  }
}
