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
  private final com.densitycoach.training.TrainingWorkspaceService workspace;

  public SessionService(
      TrainingSessionRepository sessionRepository,
      WorkoutTemplateService templateService,
      NextTargetService nextTargetService,
      SessionSummaryService summaryService,
      ProgressionEngine progressionEngine,
      ProgressionAiDecisionEnhancer progressionAiDecisionEnhancer,
      ProgressionAiOrchestrator progressionAiOrchestrator,
      CurrentUser currentUser,
      com.densitycoach.training.TrainingWorkspaceService workspace
  ) {
    this.sessionRepository = sessionRepository;
    this.templateService = templateService;
    this.nextTargetService = nextTargetService;
    this.summaryService = summaryService;
    this.progressionEngine = progressionEngine;
    this.progressionAiDecisionEnhancer = progressionAiDecisionEnhancer;
    this.progressionAiOrchestrator = progressionAiOrchestrator;
    this.currentUser = currentUser;
    this.workspace = workspace;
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
    if (request.scheduleOccurrenceId() != null) {
      var prefix = userId + ":";
      if (!request.scheduleOccurrenceId().startsWith(prefix)) throw new ValidationException("Schedule occurrence belongs to another account");
      java.time.LocalDate date;
      try { date = java.time.LocalDate.parse(request.scheduleOccurrenceId().substring(prefix.length())); }
      catch (java.time.DateTimeException e) { throw new ValidationException("Invalid schedule occurrence"); }
      var occurrence = workspace.schedule(date, date).get(0);
      if (!template.getId().equals(occurrence.templateId()) || occurrence.skipped()) throw new ConflictException("Scheduled workout changed. Keep this as an unscheduled workout or resolve the schedule.");
    }
    var snapshot = request.routineRevisionId() == null ? com.densitycoach.templates.TemplateDto.from(template) : templateService.snapshotFor(template, request.routineRevisionId());
    var session = new TrainingSession(
        template.getId(),
        snapshot.name(),
        snapshot.intervalType(),
        normalizeIdempotencyKey(request.clientRequestId()),
        userId,
        snapshot.progressionMode(),
        snapshot.sessionIntent()
    );
    var sessionOrder = 1;
    session.setWorkoutMode(snapshot.workoutMode());
    session.setRoutineRevisionId(snapshot.routineRevisionId());
    session.setScheduleOccurrenceId(request.scheduleOccurrenceId());
    if (request.startedAt() != null) { validateTimestamp(request.startedAt()); session.setStartedAt(request.startedAt()); }
    var recommendation = request.nextTargetId() == null ? null : nextTargetService.ownedTarget(request.nextTargetId(), template.getId());
    session.setAppliedTargetId(request.nextTargetId());

    for (var exercise : snapshot.blocks()) {
      var prescription = exercise.prescription();
      if (recommendation != null && prescription != null) {
        var original = prescription;
        prescription = recommendation.getExerciseTargets().stream()
            .filter(item -> item.getExerciseId().equals(exercise.id()) && item.getPrescription() != null && item.getPrescription().comparisonKey().equals(original.comparisonKey()))
            .map(com.densitycoach.nexttargets.NextTargetItem::getPrescription).findFirst().orElse(original);
      }
      if (request.prescriptionOverrides() != null && request.prescriptionOverrides().containsKey(exercise.id())) {
        var override = request.prescriptionOverrides().get(exercise.id());
        if (prescription == null || override == null || !override.comparisonKey().equals(prescription.comparisonKey())) throw new ValidationException("Draft prescription must preserve exercise identity");
        prescription = override;
      }
      var workingSets = exercise.plannedSets();
      if (recommendation != null && prescription != null) {
        var key = prescription.comparisonKey();
        workingSets = recommendation.getExerciseTargets().stream().filter(item -> item.getExerciseId().equals(exercise.id()) && item.getPrescription() != null && item.getPrescription().comparisonKey().equals(key))
            .map(com.densitycoach.nexttargets.NextTargetItem::getTargetSets).filter(java.util.Objects::nonNull).findFirst().orElse(workingSets);
      }
      var explicit = exercise.setPlans() == null ? java.util.List.<com.densitycoach.training.SetPlan>of() : exercise.setPlans();
      if (recommendation != null && prescription != null) {
        var identity = prescription.comparisonKey();
        var recommended = recommendation.getExerciseTargets().stream()
            .filter(item -> item.getExerciseId().equals(exercise.id()) && item.getPrescription() != null && item.getPrescription().comparisonKey().equals(identity))
            .filter(item -> item.getSetPlans() != null && !item.getSetPlans().isEmpty()).findFirst();
        if (recommended.isPresent()) {
          var plans = new java.util.ArrayList<com.densitycoach.training.SetPlan>();
          if (explicit.isEmpty()) {
            for (int i = 0; i < exercise.warmupSets(); i++) plans.add(new com.densitycoach.training.SetPlan(exercise.id() + ":warmup:" + i,
                exercise.prescription().withRole(com.densitycoach.training.SetPrescription.SetRole.WARMUP), null));
          } else explicit.stream().filter(p -> p.prescription().setRole() == com.densitycoach.training.SetPrescription.SetRole.WARMUP).forEach(plans::add);
          plans.addAll(recommended.get().getSetPlans());
          explicit.stream().filter(p -> p.prescription().setRole() == com.densitycoach.training.SetPrescription.SetRole.BACKOFF).forEach(plans::add);
          explicit = plans;
        }
      }
      if (request.setPlanOverrides() != null && request.setPlanOverrides().containsKey(exercise.id())) {
        explicit = request.setPlanOverrides().get(exercise.id());
        if (explicit == null || explicit.isEmpty() || explicit.size() > 40) throw new ValidationException("Invalid draft sets");
        for (var p : explicit) if (prescription == null || !p.prescription().comparisonKey().equals(prescription.comparisonKey())) throw new ValidationException("Draft sets must preserve exercise identity");
      }
      int count = explicit.isEmpty() ? workingSets + exercise.warmupSets() : explicit.size();
      var usedKeys = new java.util.HashSet<String>();
      for (var setNumber = 1; setNumber <= count; setNumber++) {
        var warmup = setNumber <= exercise.warmupSets();
        var spec = explicit.isEmpty() ? null : explicit.get(setNumber - 1);
        var p = spec == null ? prescription == null ? null : warmup ? prescription.withRole(com.densitycoach.training.SetPrescription.SetRole.WARMUP) : prescription : spec.prescription();
        var key = spec == null ? exercise.id() + ":" + setNumber : spec.setKey();
        if (!usedKeys.add(key)) throw new ValidationException("Duplicate set key");
        var planned = new PlannedSet(
            exercise.id(),
            exercise.name(),
            sessionOrder++,
            setNumber,
            p == null ? exercise.target().value() : p.repMin(),
            p == null ? exercise.target().unit() : p.targetKind() == com.densitycoach.training.SetPrescription.TargetKind.DURATION ? com.densitycoach.templates.TargetUnit.SECONDS : com.densitycoach.templates.TargetUnit.REPS,
            com.densitycoach.progression.ProgressionProfile.GENERAL,
            exercise.exerciseFamily(),
            exercise.variationName(),
            exercise.variationRank(),
            p == null ? exercise.defaultLoadKg() : Double.valueOf(p.loadKg()),
            exercise.benchmarkEligible()
        );
        // Legacy interval rules still use the original progression profile.
        if (p == null) {
          planned.setProgressionProfile(exercise.progressionProfile() == null ? com.densitycoach.progression.ProgressionProfile.GENERAL : exercise.progressionProfile());
        }
        planned.setPrescription(p);
        planned.setPlanMetadata(key, spec == null ? null : spec.targetRir(), exercise.groupId(), exercise.groupRestSeconds());
        session.addPlannedSet(planned);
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
    validateEffort(request.loadKg(), request.rir());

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
      log.setRir(request.rir());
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
    log.setRir(request.rir());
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
    validateEffort(request.loadKg(), request.rir());
    var completedReps = request.status() == SetLogStatus.SKIPPED ? 0 : request.completedReps();
    log.setRir(request.rir());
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
    if (request.completedAt() != null) {
      validateTimestamp(request.completedAt());
      if (request.completedAt().isBefore(session.getStartedAt())) throw new ValidationException("Completion precedes workout start");
    }
    session.complete(request.rpe(), request.jointStress(), request.energy(), request.difficulty(), request.notes());
    if (request.completedAt() != null) session.setCompletedAt(request.completedAt());
    var enhancedTarget = progressionAiDecisionEnhancer.enhance(session, progressionEngine.generateNextTarget(session));
    var nextTarget = nextTargetService.save(enhancedTarget.target(), session);
    progressionAiOrchestrator.captureDecisionAudit(session, nextTarget, enhancedTarget.decision(), enhancedTarget.contextHash(), enhancedTarget.latencyMs());
    progressionAiOrchestrator.captureAdvice(session, nextTarget);
    return summaryService.summarize(session, nextTarget);
  }

  @Transactional
  public SessionDto appendSet(UUID sessionId, AppendSetRequest request) {
    var session = getSessionEntity(sessionId);
    ensureActive(session);
    if (session.getWorkoutMode() != com.densitycoach.training.WorkoutMode.STRENGTH) throw new ValidationException("Only strength sessions support extra sets");
    var original = session.getPlannedSets().stream().filter(s -> s.getExerciseId().equals(request.blockId())).findFirst()
        .orElseThrow(() -> new NotFoundException("Exercise block not found"));
    if (!original.getPrescription().comparisonKey().equals(request.prescription().comparisonKey())) throw new ValidationException("Extra sets must use the same exercise");
    if (session.getPlannedSets().stream().anyMatch(s -> s.getExerciseId().equals(request.blockId()) && s.getSetNumber() == request.setNumber())) return SessionDto.from(session);
    var expected = session.getPlannedSets().stream().filter(s -> s.getExerciseId().equals(request.blockId())).mapToInt(PlannedSet::getSetNumber).max().orElse(0) + 1;
    if (request.setNumber() != expected) throw new ValidationException("Unexpected extra-set number");
    var p = request.prescription();
    var set = new PlannedSet(request.blockId(), original.getExerciseName(), session.getPlannedSets().size() + 1, request.setNumber(),
        p.repMin(), original.getTargetUnit(), original.getProgressionProfile(), original.getExerciseFamily(), original.getVariationName(),
        original.getVariationRank(), p.loadKg(), false);
    set.setPrescription(p);
    set.setPlanMetadata(request.setKey() == null ? request.blockId() + ":" + request.setNumber() : request.setKey(), null, original.getGroupId(), original.getGroupRestSeconds());
    session.addPlannedSet(set);
    sessionRepository.saveAndFlush(session);
    return SessionDto.from(session);
  }

  @Transactional
  public SessionDto undoSet(UUID sessionId, UndoSetRequest request) {
    var session = getSessionEntity(sessionId);
    ensureActive(session);
    session.getSetLogs().removeIf(log -> sameBlockAndSet(log, request.blockId(), request.setNumber()));
    return SessionDto.from(session);
  }

  @Transactional
  public SessionDto substituteExercise(UUID sessionId, SubstituteExerciseRequest request) {
    var session = getSessionEntity(sessionId); ensureActive(session);
    if (session.getWorkoutMode() != com.densitycoach.training.WorkoutMode.STRENGTH) throw new ValidationException("Only strength sessions support substitutions");
    if (request.prescription().exerciseIdentity().startsWith("custom:") && !request.prescription().exerciseIdentity().startsWith("custom:" + currentUser.id() + ":")) throw new ValidationException("Exercise belongs to another account");
    if (request.blockId().equals(request.replacementBlockId()) || session.getPlannedSets().stream().anyMatch(s -> s.getExerciseId().equals(request.replacementBlockId()))) throw new ValidationException("Replacement needs a fresh block identity");
    var sets = session.getPlannedSets().stream().filter(s -> s.getExerciseId().equals(request.blockId()))
        .filter(s -> session.getSetLogs().stream().noneMatch(log -> log.getPlannedSet() == s)).toList();
    if (sets.isEmpty()) throw new ValidationException("No unlogged sets to replace");
    for (int i = 0; i < sets.size(); i++) sets.get(i).substitute(request.replacementBlockId(), request.name(), i + 1, request.prescription());
    return SessionDto.from(session);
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
        .filter(session -> currentUser.id().equals(session.getUserId()))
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
    if (completedReps < 0 || completedReps > 10000) {
      throw new ValidationException("Completed reps must be zero or greater");
    }
    if (plannedSet.getPrescription() == null && status == SetLogStatus.COMPLETED && completedReps < plannedSet.getTargetValue()) {
      throw new ValidationException("Completed sets must meet or exceed the planned target");
    }
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private boolean hasValue(String value) {
    return value != null && !value.isBlank();
  }

  private void validateEffort(Double loadKg, Integer rir) {
    if (loadKg != null && (!Double.isFinite(loadKg) || loadKg < 0 || loadKg > 2000)) throw new ValidationException("Invalid load");
    if (rir != null && (rir < 0 || rir > 10)) throw new ValidationException("RIR must be between zero and ten");
  }
  private void validateTimestamp(java.time.Instant value) {
    if (value.isAfter(java.time.Instant.now().plusSeconds(300))) throw new ValidationException("Workout time is in the future");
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
