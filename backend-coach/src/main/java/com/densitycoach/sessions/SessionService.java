package com.densitycoach.sessions;

import com.densitycoach.common.errors.ConflictException;
import com.densitycoach.common.errors.NotFoundException;
import com.densitycoach.common.errors.ValidationException;
import com.densitycoach.common.api.PageResponse;
import com.densitycoach.auth.CurrentUser;
import com.densitycoach.coach.ProgressionAiDecisionEnhancer;
import com.densitycoach.coach.ProgressionAiOrchestrator;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.progression.ProgressionEngine;
import com.densitycoach.summaries.HistorySessionDto;
import com.densitycoach.summaries.SessionSummaryDto;
import com.densitycoach.summaries.SessionSummaryService;
import com.densitycoach.summaries.SessionTimelineBlockDto;
import com.densitycoach.summaries.SessionTimelineDto;
import com.densitycoach.templates.TemplateExercise;
import com.densitycoach.templates.WorkoutTemplateService;
import java.util.UUID;
import java.util.LinkedHashMap;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionService {
  private final TrainingSessionRepository sessionRepository;
  private final WorkoutTemplateService templateService;
  private final NextTargetService nextTargetService;
  private final SessionSummaryService summaryService;
  private final ProgressionEngine progressionEngine;
  private final ProgressionAiDecisionEnhancer progressionAiDecisionEnhancer;
  private final ProgressionAiOrchestrator progressionAiOrchestrator;
  private final CurrentUser currentUser;

  public SessionService(
      TrainingSessionRepository sessionRepository,
      WorkoutTemplateService templateService,
      NextTargetService nextTargetService,
      SessionSummaryService summaryService,
      ProgressionEngine progressionEngine,
      ProgressionAiDecisionEnhancer progressionAiDecisionEnhancer,
      ProgressionAiOrchestrator progressionAiOrchestrator,
      CurrentUser currentUser
  ) {
    this.sessionRepository = sessionRepository;
    this.templateService = templateService;
    this.nextTargetService = nextTargetService;
    this.summaryService = summaryService;
    this.progressionEngine = progressionEngine;
    this.progressionAiDecisionEnhancer = progressionAiDecisionEnhancer;
    this.progressionAiOrchestrator = progressionAiOrchestrator;
    this.currentUser = currentUser;
  }

  @Transactional
  public SessionDto startSession(StartSessionRequest request) {
    var userId = currentUser.id();
    if (hasValue(request.clientRequestId())) {
      var replayedSession = sessionRepository.findByUserIdAndClientRequestId(userId, request.clientRequestId());
      if (replayedSession.isPresent()) {
        return SessionDto.from(replayedSession.get());
      }
    }

    sessionRepository.findFirstByUserIdAndStatusOrderByStartedAtDesc(userId, SessionStatus.ACTIVE)
        .ifPresent(session -> {
          throw new ConflictException("An active session already exists: " + session.getId());
        });

    var template = templateService.getTemplateEntity(request.templateId());
    var session = new TrainingSession(
        template.getId(),
        template.getName(),
        template.getIntervalType(),
        normalizeIdempotencyKey(request.clientRequestId()),
        userId,
        template.getProgressionMode(),
        template.getSessionIntent()
    );
    var sessionOrder = 1;

    for (TemplateExercise exercise : template.getExercises()) {
      for (var setNumber = 1; setNumber <= exercise.getSets(); setNumber++) {
        session.addPlannedSet(new PlannedSet(
            exercise.getId().toString(),
            exercise.getName(),
            sessionOrder++,
            setNumber,
            exercise.getTargetValue(),
            exercise.getTargetUnit(),
            exercise.getProgressionProfile(),
            exercise.getExerciseFamily(),
            exercise.getVariationName(),
            exercise.getVariationRank(),
            exercise.getDefaultLoadKg(),
            exercise.isBenchmarkEligible()
        ));
      }
    }

    return SessionDto.from(sessionRepository.save(session));
  }

  @Transactional(readOnly = true)
  public SessionDto getActiveSession() {
    return SessionDto.from(sessionRepository.findFirstByUserIdAndStatusOrderByStartedAtDesc(currentUser.id(), SessionStatus.ACTIVE)
        .orElseThrow(() -> new NotFoundException("No active session found")));
  }

  @Transactional(readOnly = true)
  public PageResponse<HistorySessionDto> getSessionHistory(Pageable pageable) {
    var page = sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(currentUser.id(), SessionStatus.COMPLETED, pageable)
        .map(session -> summaryService.toHistoryItem(session, nextTargetService.getForSession(session)));

    return PageResponse.from(page);
  }

  @Transactional(readOnly = true)
  public SessionDto getSession(UUID sessionId) {
    return SessionDto.from(getSessionEntity(sessionId));
  }

  @Transactional
  public SetLogDto logSet(UUID sessionId, LogSetRequest request) {
    var session = getSessionEntity(sessionId);
    ensureActive(session);
    var plannedSet = findPlannedSet(session, request.blockId(), request.setNumber());

    validateLog(plannedSet, request.completedReps(), request.status());
    var completedReps = request.status() == SetLogStatus.SKIPPED ? 0 : request.completedReps();

    var existingLog = session.getSetLogs().stream()
        .filter(log -> hasValue(request.clientRequestId()) && request.clientRequestId().equals(log.getClientRequestId()))
        .findFirst()
        .or(() -> session.getSetLogs().stream()
            .filter(log -> sameBlockAndSet(log, request.blockId(), request.setNumber()))
            .findFirst());

    if (existingLog.isPresent()) {
      var log = existingLog.get();
      log.update(
          completedReps,
          request.status(),
          request.loadKg(),
          valueOrDefault(request.variationName(), plannedSet.getVariationName()),
          Boolean.TRUE.equals(request.usedBodyweightFallback())
      );
      return SetLogDto.from(log);
    }

    var log = new SetLog(
        plannedSet,
        completedReps,
        request.status(),
        request.loadKg(),
        valueOrDefault(request.variationName(), plannedSet.getVariationName()),
        Boolean.TRUE.equals(request.usedBodyweightFallback()),
        normalizeIdempotencyKey(request.clientRequestId())
    );
    session.addSetLog(log);
    sessionRepository.saveAndFlush(session);
    return SetLogDto.from(log);
  }

  @Transactional
  public SetLogDto updateSetLog(UUID sessionId, UUID setLogId, UpdateSetLogRequest request) {
    var session = getSessionEntity(sessionId);
    ensureActive(session);
    var log = session.getSetLogs().stream()
        .filter(existing -> existing.getId().equals(setLogId))
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Set log not found: " + setLogId));

    validateLog(log.getPlannedSet(), request.completedReps(), request.status());
    var completedReps = request.status() == SetLogStatus.SKIPPED ? 0 : request.completedReps();
    log.update(
        completedReps,
        request.status(),
        request.loadKg(),
        valueOrDefault(request.variationName(), log.getPlannedSet().getVariationName()),
        Boolean.TRUE.equals(request.usedBodyweightFallback())
    );
    return SetLogDto.from(log);
  }

  @Transactional
  public SessionSummaryDto completeSession(UUID sessionId, CompleteSessionRequest request) {
    var session = getSessionEntity(sessionId);
    if (session.getStatus() == SessionStatus.COMPLETED) {
      return summaryService.summarize(session, nextTargetService.getForSession(session));
    }
    ensureActive(session);
    session.complete(request.rpe(), request.jointStress(), request.energy(), request.difficulty(), request.notes());
    var enhancedTarget = progressionAiDecisionEnhancer.enhance(session, progressionEngine.generateNextTarget(session));
    var nextTarget = nextTargetService.save(enhancedTarget.target(), session);
    progressionAiOrchestrator.captureDecisionAudit(session, nextTarget, enhancedTarget.decision(), enhancedTarget.contextHash(), enhancedTarget.latencyMs());
    progressionAiOrchestrator.captureAdvice(session, nextTarget);
    return summaryService.summarize(session, nextTarget);
  }

  @Transactional
  public SessionDto cancelSession(UUID sessionId) {
    var session = getSessionEntity(sessionId);
    if (session.getStatus() == SessionStatus.COMPLETED) {
      throw new ConflictException("Completed sessions cannot be cancelled: " + sessionId);
    }
    if (session.getStatus() == SessionStatus.CANCELLED) {
      return SessionDto.from(session);
    }
    session.cancel();
    return SessionDto.from(session);
  }

  @Transactional(readOnly = true)
  public SessionSummaryDto getSummary(UUID sessionId) {
    var session = getSessionEntity(sessionId);
    if (session.getStatus() != SessionStatus.COMPLETED) {
      throw new ConflictException("Session is not completed yet: " + sessionId);
    }

    return summaryService.summarize(session, nextTargetService.getForSession(session));
  }

  @Transactional(readOnly = true)
  public SessionTimelineDto getTimeline(UUID sessionId) {
    var session = getSessionEntity(sessionId);
    if (session.getStatus() != SessionStatus.COMPLETED) {
      throw new ConflictException("Session is not completed yet: " + sessionId);
    }
    var nextTarget = nextTargetService.getForSession(session);
    var blocks = new LinkedHashMap<String, java.util.List<PlannedSet>>();
    session.getPlannedSets().forEach(set -> blocks.computeIfAbsent(set.getExerciseId(), ignored -> new java.util.ArrayList<>()).add(set));
    var timelineBlocks = blocks.entrySet().stream()
        .map(entry -> {
          var plannedSets = entry.getValue();
          var firstSet = plannedSets.get(0);
          var logs = session.getSetLogs().stream()
              .filter(log -> log.getPlannedSet().getExerciseId().equals(entry.getKey()))
              .toList();
          var item = nextTarget.getExerciseTargets().stream()
              .filter(target -> target.getExerciseId().equals(entry.getKey()))
              .findFirst();
          return new SessionTimelineBlockDto(
              entry.getKey(),
              firstSet.getExerciseName(),
              plannedSets.size() + "x" + firstSet.getTargetValue() + " " + firstSet.getTargetUnit(),
              exerciseCompletedText(logs),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getClassification).orElse(nextTarget.getClassification()),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getDecision).orElse(nextTarget.getDecision()),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getTargetText).orElse(nextTarget.getTargetText()),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getProgressionLever).orElse(nextTarget.getProgressionLever()),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getExplanation).orElse(nextTarget.getExplanation()),
              item.map(com.densitycoach.nexttargets.NextTargetItem::getWhyThisTarget).orElse(nextTarget.getWhyThisTarget()),
              nextTargetService.snapshotFor(session.getId(), entry.getKey())
          );
        })
        .toList();
    return new SessionTimelineDto(session.getId(), session.getTemplateName(), timelineBlocks);
  }

  private TrainingSession getSessionEntity(UUID sessionId) {
    return sessionRepository.findById(sessionId)
        .filter(session -> session.getUserId() == null || session.getUserId().equals(currentUser.id()))
        .orElseThrow(() -> new NotFoundException("Session not found: " + sessionId));
  }

  private PlannedSet findPlannedSet(TrainingSession session, String blockId, int setNumber) {
    return session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(blockId) && set.getSetNumber() == setNumber)
        .findFirst()
        .orElseThrow(() -> new NotFoundException("Planned set not found for block " + blockId + " set " + setNumber));
  }

  private boolean sameBlockAndSet(SetLog log, String blockId, int setNumber) {
    var plannedSet = log.getPlannedSet();
    return plannedSet.getExerciseId().equals(blockId) && plannedSet.getSetNumber() == setNumber;
  }

  private void ensureActive(TrainingSession session) {
    if (session.getStatus() != SessionStatus.ACTIVE) {
      throw new ConflictException("Session is not active: " + session.getId());
    }
  }

  private void validateLog(PlannedSet plannedSet, int completedReps, SetLogStatus status) {
    if (completedReps < 0) {
      throw new ValidationException("Completed reps must be zero or greater");
    }
    if (status == SetLogStatus.COMPLETED && completedReps < plannedSet.getTargetValue()) {
      throw new ValidationException("Completed sets must meet or exceed the planned target");
    }
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private boolean hasValue(String value) {
    return value != null && !value.isBlank();
  }

  private String normalizeIdempotencyKey(String value) {
    return hasValue(value) ? value : null;
  }

  private String exerciseCompletedText(java.util.List<SetLog> logs) {
    if (logs.isEmpty()) {
      return "No sets logged";
    }
    return logs.stream()
        .collect(java.util.stream.Collectors.groupingBy(
            log -> log.getCompletedValue() + loadSuffix(log),
            java.util.LinkedHashMap::new,
            java.util.stream.Collectors.counting()
        ))
        .entrySet().stream()
        .map(entry -> entry.getValue() + "x" + entry.getKey())
        .reduce((left, right) -> left + " + " + right)
        .orElse("No sets logged");
  }

  private String loadSuffix(SetLog log) {
    if (log.isUsedBodyweightFallback()) {
      return " BW";
    }
    if (log.getLoadKg() == null) {
      return "";
    }
    return " +" + (log.getLoadKg() % 1 == 0 ? log.getLoadKg().intValue() : log.getLoadKg()) + "kg";
  }

}
