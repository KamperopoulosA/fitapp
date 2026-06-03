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
    Instant createdAt
) {
}
