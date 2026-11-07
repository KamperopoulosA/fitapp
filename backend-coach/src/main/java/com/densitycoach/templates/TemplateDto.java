package com.densitycoach.templates;

import java.util.Arrays;
import java.util.List;
import com.densitycoach.progression.ProgressionMode;
import com.densitycoach.progression.SessionIntent;

public record TemplateDto(
    String id,
    String name,
    TemplateCategory category,
    String focus,
    String description,
    IntervalType intervalType,
    int estimatedDurationMinutes,
    int plannedSets,
    String plannedTargetText,
    boolean customTemplate,
    String routineFolder,
    List<String> tags,
    String level,
    List<String> equipment,
    ProgressionMode progressionMode,
    SessionIntent sessionIntent,
    TemplateTimingDto timing,
    List<TemplateBlockDto> blocks,
    List<TemplateExerciseDto> exercises,
    com.densitycoach.training.WorkoutMode workoutMode,
    String routineRevisionId,
    long version
) {
  public static TemplateDto from(WorkoutTemplate template) {
    var exercises = template.getExercises();

    return new TemplateDto(
        template.getId(),
        template.getName(),
        template.getCategory(),
        template.getFocus(),
        template.getFocus(),
        template.getIntervalType(),
        template.getEstimatedDurationMinutes(),
        exercises.stream().mapToInt(TemplateExercise::getSets).sum(),
        exercises.stream()
            .map(exercise -> exercise.getSets() + "x" + exercise.getTargetValue() + " " + exercise.getTargetUnit())
            .reduce((left, right) -> left + " / " + right)
            .orElse("No planned work"),
        template.isCustomTemplate(),
        template.getRoutineFolder(),
        split(template.getTags()),
        template.getLevel(),
        split(template.getEquipment()),
        template.getProgressionMode(),
        template.getSessionIntent(),
        new TemplateTimingDto(template.getWorkSeconds(), template.getRestSeconds()),
        exercises.stream().map(TemplateBlockDto::from).toList(),
        exercises.stream().map(TemplateExerciseDto::from).toList(),
        template.getWorkoutMode(), template.getRoutineRevisionId(), template.getVersion()
    );
  }

  private static List<String> split(String value) {
    if (value == null || value.isBlank()) {
      return List.of();
    }
    return Arrays.stream(value.split("\\s*,\\s*")).filter(part -> !part.isBlank()).toList();
  }
}
