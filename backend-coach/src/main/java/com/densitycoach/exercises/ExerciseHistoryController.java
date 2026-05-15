package com.densitycoach.exercises;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/exercises")
public class ExerciseHistoryController {
  private final ExerciseHistoryService service;

  public ExerciseHistoryController(ExerciseHistoryService service) {
    this.service = service;
  }

  @GetMapping("/{exerciseId}/history")
  List<ExerciseHistoryItemDto> history(@PathVariable String exerciseId) {
    return service.history(exerciseId);
  }

  @GetMapping("/{exerciseId}/trend")
  ExerciseTrendDto trend(@PathVariable String exerciseId) {
    return service.trend(exerciseId);
  }
}
