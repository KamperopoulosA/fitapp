package com.densitycoach.sync;

public record SyncEntityMappingDto(
    String localId,
    String serverId,
    String entityType
) {
}
