package com.densitycoach.sync;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.Map;

public record SyncMutationDto(
    @NotBlank String clientMutationId,
    @NotNull SyncMutationOperation operation,
    String localEntityId,
    String entityId,
    Map<String, Object> body,
    Instant createdAt,
    java.util.UUID ownerUserId,
    Integer schemaVersion,
    java.util.List<String> dependsOn
) {
  public SyncMutationDto(String clientMutationId, SyncMutationOperation operation, String localEntityId,
      String entityId, Map<String, Object> body, Instant createdAt, java.util.UUID ownerUserId, Integer schemaVersion) {
    this(clientMutationId, operation, localEntityId, entityId, body, createdAt, ownerUserId, schemaVersion, null);
  }
  public SyncMutationDto(String clientMutationId, SyncMutationOperation operation, String localEntityId,
      String entityId, Map<String, Object> body, Instant createdAt) {
    this(clientMutationId, operation, localEntityId, entityId, body, createdAt, null, null);
  }
}
