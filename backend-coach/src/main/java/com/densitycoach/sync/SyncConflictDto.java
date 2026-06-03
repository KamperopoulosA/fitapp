package com.densitycoach.sync;

public record SyncConflictDto(
    String clientMutationId,
    SyncMutationOperation operation,
    String message
) {
}
