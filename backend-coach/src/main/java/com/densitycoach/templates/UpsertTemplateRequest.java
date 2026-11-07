package com.densitycoach.templates;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import com.densitycoach.progression.ProgressionMode;
import com.densitycoach.progression.SessionIntent;

public record UpsertTemplateRequest(
    @NotBlank String name,
    @NotNull TemplateCategory category,
    @NotBlank String focus,
    @NotNull IntervalType intervalType,
    @Min(1) int estimatedDurationMinutes,
    @Min(1) int workSeconds,
    @Min(0) int restSeconds,
    ProgressionMode progressionMode,
    SessionIntent sessionIntent,
    @NotEmpty List<@Valid TemplateExerciseRequest> exercises,
    com.densitycoach.training.WorkoutMode workoutMode,
    String routineRevisionId,
    Long expectedVersion
) {
  public UpsertTemplateRequest(String name, TemplateCategory category, String focus, IntervalType intervalType,
      int estimatedDurationMinutes, int workSeconds, int restSeconds, ProgressionMode progressionMode,
      SessionIntent sessionIntent, List<TemplateExerciseRequest> exercises, com.densitycoach.training.WorkoutMode workoutMode) {
    this(name, category, focus, intervalType, estimatedDurationMinutes, workSeconds, restSeconds, progressionMode, sessionIntent, exercises, workoutMode, null, null);
  }
  public UpsertTemplateRequest(String name, TemplateCategory category, String focus, IntervalType intervalType,
      int estimatedDurationMinutes, int workSeconds, int restSeconds, ProgressionMode progressionMode,
      SessionIntent sessionIntent, List<TemplateExerciseRequest> exercises) {
    this(name, category, focus, intervalType, estimatedDurationMinutes, workSeconds, restSeconds,
        progressionMode, sessionIntent, exercises, null);
  }
}
