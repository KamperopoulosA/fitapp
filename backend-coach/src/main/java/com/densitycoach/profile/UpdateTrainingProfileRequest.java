package com.densitycoach.profile;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.List;

public record UpdateTrainingProfileRequest(
    @Size(max = 255) String goal,
    ExperienceLevel experienceLevel,
    @Min(1) @Max(7) Integer trainingDaysPerWeek,
    @Min(10) @Max(180) Integer preferredSessionMinutes,
    List<@Size(max = 80) String> equipment,
    @Size(max = 1024) String constraintNotes,
    ProgressionAggressiveness progressionAggressiveness
) {
}
