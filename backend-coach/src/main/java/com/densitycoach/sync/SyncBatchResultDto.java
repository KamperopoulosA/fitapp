package com.densitycoach.sync;

import java.util.List;

public record SyncBatchResultDto(
    String syncCursor,
    List<SyncMutationResultDto> results,
    List<SyncEntityMappingDto> mappings,
    List<SyncConflictDto> conflicts
) {
}
