package com.densitycoach.sync;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import java.time.Instant;
import java.util.UUID;

@Entity
public class SyncMutationAudit {
  @Id
  @GeneratedValue
  private UUID id;
  private UUID userId;
  private String clientMutationId;

  @Enumerated(EnumType.STRING)
  private SyncMutationOperation operation;

  @Enumerated(EnumType.STRING)
  private SyncMutationStatus status;

  private String serverEntityId;
  @Column(columnDefinition = "text")
  private String responseJson;
  @Column(length = 2048)
  private String error;
  private Instant createdAt = Instant.now();
  private Instant updatedAt = Instant.now();

  protected SyncMutationAudit() {
  }

  public SyncMutationAudit(UUID userId, String clientMutationId, SyncMutationOperation operation) {
    this.userId = userId;
    this.clientMutationId = clientMutationId;
    this.operation = operation;
    this.status = SyncMutationStatus.FAILED;
  }

  public void mark(SyncMutationStatus status, String serverEntityId, String responseJson, String error) {
    this.status = status;
    this.serverEntityId = serverEntityId;
    this.responseJson = responseJson;
    this.error = error;
    this.updatedAt = Instant.now();
  }

  public String getClientMutationId() {
    return clientMutationId;
  }

  public SyncMutationOperation getOperation() {
    return operation;
  }

  public SyncMutationStatus getStatus() {
    return status;
  }

  public String getServerEntityId() {
    return serverEntityId;
  }

  public String getResponseJson() {
    return responseJson;
  }

  public String getError() {
    return error;
  }
}
