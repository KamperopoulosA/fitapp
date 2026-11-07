package com.densitycoach.templates;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
public class RoutineRevision {
  @Id private String id;
  @Column(nullable = false) private String templateId;
  private UUID ownerId;
  @Column(nullable = false, columnDefinition = "text") private String snapshotJson;
  private Instant createdAt;
  protected RoutineRevision() { }
  public RoutineRevision(String id, String templateId, UUID ownerId, String snapshotJson) {
    this.id = id; this.templateId = templateId; this.ownerId = ownerId; this.snapshotJson = snapshotJson; createdAt = Instant.now();
  }
  public String getTemplateId() { return templateId; }
  public UUID getOwnerId() { return ownerId; }
  public String getSnapshotJson() { return snapshotJson; }
}
