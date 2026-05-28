package com.densitycoach.exercises;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class ExerciseCatalogController {
  private final ExerciseCatalogService service;

  public ExerciseCatalogController(ExerciseCatalogService service) {
    this.service = service;
  }

  @GetMapping("/exercises")
  List<ExerciseDto> listExercises(
      @RequestParam(required = false) String movementFamily,
      @RequestParam(required = false) ExerciseModality modality,
      @RequestParam(required = false) ExerciseDifficulty difficulty,
      @RequestParam(required = false) String equipment
  ) {
    return service.list(movementFamily, modality, difficulty, equipment);
  }

  @GetMapping("/exercises/{id}")
  ExerciseDto getExercise(@PathVariable String id) {
    return service.get(id);
  }

  @GetMapping("/skills/tracks")
  List<SkillTrackDto> skillTracks() {
    return service.skillTracks();
  }
}
