package com.densitycoach.sync;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;

public record SyncBatchRequestDto(
    @NotNull List<@Valid SyncMutationDto> mutations,
    Map<String, String> idMap
) {
}
