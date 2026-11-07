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
    String clientRequestId,
    @Min(0) @jakarta.validation.constraints.Max(10) Integer rir
) {
  public LogSetRequest(String blockId, int setNumber, int completedReps, SetLogStatus status, Double loadKg,
      String variationName, Boolean usedBodyweightFallback, String clientRequestId) {
    this(blockId, setNumber, completedReps, status, loadKg, variationName, usedBodyweightFallback, clientRequestId, null);
  }
}
