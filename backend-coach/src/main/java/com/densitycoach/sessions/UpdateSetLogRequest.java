package com.densitycoach.sessions;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UpdateSetLogRequest(
    @Min(0) int completedReps,
    @NotNull SetLogStatus status,
    Double loadKg,
    String variationName,
    Boolean usedBodyweightFallback,
    String clientRequestId
) {
}
