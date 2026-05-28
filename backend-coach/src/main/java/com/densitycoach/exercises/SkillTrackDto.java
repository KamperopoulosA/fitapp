package com.densitycoach.exercises;

import java.util.List;

public record SkillTrackDto(
    String id,
    String name,
    String focus,
    List<ExerciseDto> progressions
) {
}
