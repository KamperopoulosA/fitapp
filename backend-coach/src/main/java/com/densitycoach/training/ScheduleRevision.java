package com.densitycoach.training;
import jakarta.persistence.*;
import java.time.*;
import java.util.UUID;
@Entity
public class ScheduleRevision {
  @Id private UUID id;
  private UUID userId;
  private LocalDate effectiveFrom;
  private Instant createdAt;
  @Column(columnDefinition = "text") private String settingsJson;
  protected ScheduleRevision() { }
  public ScheduleRevision(UUID userId, LocalDate effectiveFrom, String json) { id = UUID.randomUUID(); this.userId = userId; this.effectiveFrom = effectiveFrom; settingsJson = json; createdAt = Instant.now(); }
  public LocalDate getEffectiveFrom() { return effectiveFrom; }
  public String getSettingsJson() { return settingsJson; }
}
