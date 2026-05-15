package com.densitycoach.sessions;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record LogSetRequest(
    @NotBlank String blockId,
    @Min(1) int setNumber,
    @Min(0) int completedReps,
    @NotNull SetLogStatus status,
    Double loadKg,
    String variationName,
    Boolean usedBodyweightFallback,
    String clientRequestId
) {
}
