package com.densitycoach.sessions;

import com.densitycoach.training.SetPrescription;
import jakarta.validation.constraints.*;

public record AppendSetRequest(@NotBlank String blockId, @Min(1) int setNumber,
    @NotNull SetPrescription prescription, String clientRequestId, String setKey) {
  public AppendSetRequest(String blockId, int setNumber, SetPrescription prescription, String clientRequestId) { this(blockId, setNumber, prescription, clientRequestId, null); }
}
