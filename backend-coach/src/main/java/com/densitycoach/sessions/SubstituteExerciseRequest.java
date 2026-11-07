package com.densitycoach.sessions;
import com.densitycoach.training.SetPrescription;
import jakarta.validation.constraints.*;
public record SubstituteExerciseRequest(@NotBlank String blockId, @NotBlank String replacementBlockId,
    @NotBlank String name, @NotNull SetPrescription prescription, String clientRequestId) { }
