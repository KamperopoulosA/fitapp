package com.densitycoach.profile;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public record TrainingProfileDto(
    String goal,
    ExperienceLevel experienceLevel,
    int trainingDaysPerWeek,
    int preferredSessionMinutes,
    List<String> equipment,
    String constraintNotes,
    ProgressionAggressiveness progressionAggressiveness,
    Instant updatedAt
) {
  static TrainingProfileDto from(TrainingProfile profile) {
    return new TrainingProfileDto(
        profile.getGoal(),
        profile.getExperienceLevel(),
        profile.getTrainingDaysPerWeek(),
        profile.getPreferredSessionMinutes(),
        split(profile.getEquipment()),
        profile.getConstraintNotes(),
        profile.getProgressionAggressiveness(),
        profile.getUpdatedAt()
    );
  }

  private static List<String> split(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    return Arrays.stream(value.split("\\s*,\\s*")).filter(part -> !part.isBlank()).toList();
  }
}
