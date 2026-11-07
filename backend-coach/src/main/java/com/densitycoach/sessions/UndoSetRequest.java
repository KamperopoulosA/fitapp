package com.densitycoach.sessions;
import jakarta.validation.constraints.*;
public record UndoSetRequest(@NotBlank String blockId, @Min(1) int setNumber, String clientRequestId) { }
