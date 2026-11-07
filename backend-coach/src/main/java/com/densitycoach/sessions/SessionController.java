package com.densitycoach.sessions;

import jakarta.validation.Valid;
import java.util.UUID;
import com.densitycoach.common.api.PageResponse;
import com.densitycoach.summaries.HistorySessionDto;
import com.densitycoach.summaries.SessionSummaryDto;
import com.densitycoach.summaries.SessionTimelineDto;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/sessions")
public class SessionController {
  private final SessionService service;

  public SessionController(SessionService service) {
    this.service = service;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  SessionDto startSession(@Valid @RequestBody StartSessionRequest request) {
    return service.startSession(request);
  }

  @GetMapping
  PageResponse<HistorySessionDto> getSessionHistory(
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size
  ) {
    return service.getSessionHistory(PageRequest.of(page, size));
  }

  @GetMapping("/active")
  SessionDto getActiveSession() {
    return service.getActiveSession();
  }

  @GetMapping("/{sessionId}")
  SessionDto getSession(@PathVariable UUID sessionId) {
    return service.getSession(sessionId);
  }

  @PostMapping("/{sessionId}/sets")
  @ResponseStatus(HttpStatus.CREATED)
  SetLogDto logSet(@PathVariable UUID sessionId, @Valid @RequestBody LogSetRequest request) {
    return service.logSet(sessionId, request);
  }

  @PostMapping("/{sessionId}/planned-sets")
  SessionDto appendSet(@PathVariable UUID sessionId, @Valid @RequestBody AppendSetRequest request) {
    return service.appendSet(sessionId, request);
  }

  @PostMapping("/{sessionId}/undo-set")
  SessionDto undoSet(@PathVariable UUID sessionId, @Valid @RequestBody UndoSetRequest request) {
    return service.undoSet(sessionId, request);
  }
  @PostMapping("/{sessionId}/substitute")
  SessionDto substitute(@PathVariable UUID sessionId, @Valid @RequestBody SubstituteExerciseRequest request) {
    return service.substituteExercise(sessionId, request);
  }

  @PatchMapping("/{sessionId}/sets/{setLogId}")
  SetLogDto updateSetLog(
      @PathVariable UUID sessionId,
      @PathVariable UUID setLogId,
      @Valid @RequestBody UpdateSetLogRequest request
  ) {
    return service.updateSetLog(sessionId, setLogId, request);
  }

  @PostMapping("/{sessionId}/complete")
  SessionSummaryDto completeSession(
      @PathVariable UUID sessionId,
      @Valid @RequestBody(required = false) CompleteSessionRequest request
  ) {
    return service.completeSession(sessionId, request == null ? new CompleteSessionRequest(null, null, null, null, null, null) : request);
  }

  @PostMapping("/{sessionId}/cancel")
  SessionDto cancelSession(@PathVariable UUID sessionId) {
    return service.cancelSession(sessionId);
  }

  @GetMapping("/{sessionId}/summary")
  SessionSummaryDto getSummary(@PathVariable UUID sessionId) {
    return service.getSummary(sessionId);
  }

  @GetMapping("/{sessionId}/timeline")
  SessionTimelineDto getTimeline(@PathVariable UUID sessionId) {
    return service.getTimeline(sessionId);
  }
}
