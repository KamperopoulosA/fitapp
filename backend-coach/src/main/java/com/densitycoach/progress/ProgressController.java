package com.densitycoach.progress;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/progress")
public class ProgressController {
  private final ProgressService service;

  public ProgressController(ProgressService service) {
    this.service = service;
  }

  @GetMapping("/overview")
  ProgressOverviewDto overview() {
    return service.overview();
  }

  @GetMapping("/exercises/{exerciseId}")
  ExerciseProgressDto exercise(@PathVariable String exerciseId) {
    return service.exercise(exerciseId);
  }
}
