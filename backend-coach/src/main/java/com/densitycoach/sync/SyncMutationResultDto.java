package com.densitycoach.sync;

import com.fasterxml.jackson.databind.JsonNode;

public record SyncMutationResultDto(
    String clientMutationId,
    SyncMutationOperation operation,
    SyncMutationStatus status,
    String serverEntityId,
    JsonNode response,
    String error
) {
}
