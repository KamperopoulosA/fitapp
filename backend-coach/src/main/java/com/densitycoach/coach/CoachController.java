package com.densitycoach.coach;

import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/coach")
public class CoachController {
  private final CoachService service;

  public CoachController(CoachService service) {
    this.service = service;
  }

  @GetMapping("/today")
  CoachInsightDto today() {
    return service.today();
  }

  @GetMapping("/sessions/{sessionId}")
  CoachInsightDto session(@PathVariable UUID sessionId) {
    return service.session(sessionId);
  }
}
