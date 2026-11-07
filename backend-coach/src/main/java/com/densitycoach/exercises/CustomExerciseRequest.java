package com.densitycoach.exercises;
import jakarta.validation.constraints.*;
public record CustomExerciseRequest(@NotBlank @Size(max=180) String id, @NotBlank @Size(max=180) String name,
    @NotBlank @Size(max=180) String movementFamily, @Size(max=500) String muscles,
    @NotBlank @Size(max=180) String equipment, @Size(max=4000) String instructions,
    boolean bodyweightCapable, boolean loadCapable, boolean archived, Long expectedVersion) { }
