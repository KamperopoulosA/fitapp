package com.densitycoach.sync;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sync")
public class SyncController {
  private final SyncService service;

  public SyncController(SyncService service) {
    this.service = service;
  }

  @GetMapping("/bootstrap")
  SyncBootstrapDto bootstrap() {
    return service.bootstrap();
  }

  @GetMapping("/changes")
  SyncBootstrapDto changes(@RequestParam(required = false) String since) {
    return service.changes(since);
  }

  @PostMapping("/mutations")
  SyncBatchResultDto mutations(@Valid @RequestBody SyncBatchRequestDto request) {
    return service.apply(request);
  }
}
