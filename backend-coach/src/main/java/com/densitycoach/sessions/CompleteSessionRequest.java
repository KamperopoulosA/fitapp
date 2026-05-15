package com.densitycoach.sessions;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record CompleteSessionRequest(
    @Min(1) @Max(10) Integer rpe,
    JointStress jointStress,
    EnergyLevel energy,
    String difficulty,
    String notes,
    String clientRequestId
) {
  public CompleteSessionRequest(Integer rpe, String difficulty, String notes) {
    this(rpe, null, null, difficulty, notes, null);
  }
}
