package com.densitycoach.training;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
public class TrainingWorkspace {
  @Id private UUID userId;
  @Column(columnDefinition = "text", nullable = false) private String settingsJson;
  @Version private long version;
  protected TrainingWorkspace() { }
  public TrainingWorkspace(UUID userId, String settingsJson) { this.userId = userId; this.settingsJson = settingsJson; }
  public String getSettingsJson() { return settingsJson; }
  public long getVersion() { return version; }
  public void setSettingsJson(String value) { settingsJson = value; }
}
