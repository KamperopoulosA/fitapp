package com.densitycoach.training;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.UUID;
@Entity
public class ScheduleOccurrence {
  @Id private String id;
  private UUID userId;
  private LocalDate workoutDate;
  private String timezone;
  private String templateId;
  private boolean skipped;
  protected ScheduleOccurrence() { }
  public ScheduleOccurrence(UUID userId, LocalDate date, String timezone, String templateId, boolean skipped) {
    id = userId + ":" + date; this.userId = userId; workoutDate = date; this.timezone = timezone; this.templateId = templateId; this.skipped = skipped;
  }
  public String getId() { return id; }
  public UUID getUserId() { return userId; }
  public LocalDate getWorkoutDate() { return workoutDate; }
  public String getTimezone() { return timezone; }
  public String getTemplateId() { return templateId; }
  public boolean isSkipped() { return skipped; }
}
