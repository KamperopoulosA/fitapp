package com.densitycoach.training;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/training")
public class TrainingController {
  private final TrainingWorkspaceService service;
  public TrainingController(TrainingWorkspaceService service) { this.service = service; }
  @GetMapping("/settings") public TrainingSettingsDto settings() { return service.settings(); }
  @PutMapping("/settings") public TrainingSettingsDto update(@Valid @RequestBody TrainingSettingsDto settings) { return service.update(settings); }
  @GetMapping("/history") public List<TrainingWorkspaceService.PreviousSet> history() { return service.history(); }
  @GetMapping("/trends") public List<TrainingWorkspaceService.ExerciseTrend> trends() { return service.trends(); }
  @GetMapping("/dashboard") public TrainingWorkspaceService.Dashboard dashboard() { return service.dashboard(); }
  @GetMapping("/schedule") public List<WeeklyScheduleService.OccurrenceDto> schedule(@RequestParam java.time.LocalDate from, @RequestParam java.time.LocalDate to) { return service.schedule(from, to); }
  public record ChallengeAction(String action) { }
  @PostMapping("/challenge") public TrainingSettingsDto challenge(@RequestBody ChallengeAction request) { return service.challenge(request.action()); }
}
