package com.densitycoach.nexttargets;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/next-targets")
public class NextTargetController {
  private final NextTargetService service;

  public NextTargetController(NextTargetService service) {
    this.service = service;
  }

  @GetMapping("/latest")
  NextTargetDto latest(@RequestParam(required = false) String templateId) {
    return service.latest(templateId);
  }
}
