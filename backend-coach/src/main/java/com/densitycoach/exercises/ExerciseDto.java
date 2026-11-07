package com.densitycoach.exercises;

import java.util.Arrays;
import java.util.List;

public record ExerciseDto(
    String id,
    String name,
    String movementFamily,
    List<String> muscles,
    String equipment,
    ExerciseModality modality,
    ExerciseDifficulty difficulty,
    String skillTrackId,
    String skillTrackName,
    int skillProgressionOrder,
    String instructions,
    boolean bodyweightCapable,
    boolean loadCapable,
    String templateHint,
    boolean custom,
    boolean archived,
    long version
) {
  static ExerciseDto from(ExerciseCatalogItem item) {
    return new ExerciseDto(
        item.getId(),
        item.getName(),
        item.getMovementFamily(),
        splitMuscles(item.getPrimaryMuscles()),
        item.getEquipment(),
        item.getModality(),
        item.getDifficulty(),
        item.getSkillTrackId(),
        item.getSkillTrackName(),
        item.getSkillProgressionOrder(),
        item.getInstructions(),
        item.isBodyweightCapable(),
        item.isLoadCapable(),
        item.getTemplateHint(), item.getOwnerId() != null, item.isArchived(), item.getVersion()
    );
  }

  private static List<String> splitMuscles(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    return Arrays.stream(value.split("\\s*,\\s*")).filter(part -> !part.isBlank()).toList();
  }
}
