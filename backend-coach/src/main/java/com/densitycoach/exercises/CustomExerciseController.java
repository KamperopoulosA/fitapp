package com.densitycoach.exercises;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/v1/custom-exercises")
public class CustomExerciseController {
  private final CustomExerciseService service;
  public CustomExerciseController(CustomExerciseService service) { this.service = service; }
  @GetMapping public List<ExerciseDto> list() { return service.list(); }
  @PostMapping public ExerciseDto create(@Valid @RequestBody CustomExerciseRequest request) { return service.create(request); }
  @PatchMapping("/{id}") public ExerciseDto update(@PathVariable String id, @Valid @RequestBody CustomExerciseRequest request) { return service.update(id, request); }
}
