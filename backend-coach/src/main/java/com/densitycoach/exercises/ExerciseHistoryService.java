package com.densitycoach.exercises;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.summaries.SessionSummaryService;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExerciseHistoryService {
  private final TrainingSessionRepository sessionRepository;
  private final NextTargetService nextTargetService;
  private final SessionSummaryService summaryService;
  private final CurrentUser currentUser;

  public ExerciseHistoryService(
      TrainingSessionRepository sessionRepository,
      NextTargetService nextTargetService,
      SessionSummaryService summaryService,
      CurrentUser currentUser
  ) {
    this.sessionRepository = sessionRepository;
    this.nextTargetService = nextTargetService;
    this.summaryService = summaryService;
    this.currentUser = currentUser;
  }

  @Transactional(readOnly = true)
  public List<ExerciseHistoryItemDto> history(String exerciseId) {
    return completedSessions().stream()
        .filter(session -> hasExercise(session, exerciseId))
        .map(session -> toHistoryItem(session, exerciseId))
        .toList();
  }

  @Transactional(readOnly = true)
  public ExerciseTrendDto trend(String exerciseId) {
    var sessions = completedSessions().stream()
        .filter(session -> hasExercise(session, exerciseId))
        .toList();
    if (sessions.isEmpty()) {
      return new ExerciseTrendDto(exerciseId, "Exercise", 0, 0, 0, 0, 0, 0, 0, "No completed sessions yet");
    }

    var current = sessions.get(0);
    var previous = sessions.size() > 1 ? sessions.get(1) : null;
    var currentTotal = completedReps(current, exerciseId);
    var previousTotal = previous == null ? 0 : completedReps(previous, exerciseId);
    var currentWeighted = weightedReps(current, exerciseId);
    var previousWeighted = previous == null ? 0 : weightedReps(previous, exerciseId);
    var planned = plannedReps(current, exerciseId);
    var percent = planned == 0 ? 0 : Math.round((currentTotal * 10000.0) / planned) / 100.0;
    var failed = current.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .filter(log -> log.getStatus() == SetLogStatus.FAILED)
        .count();
    var skipped = current.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .filter(log -> log.getStatus() == SetLogStatus.SKIPPED)
        .count();

    return new ExerciseTrendDto(
        exerciseId,
        exerciseName(current, exerciseId),
        currentTotal,
        previousTotal,
        currentWeighted,
        previousWeighted,
        percent,
        failed,
        skipped,
        trendText(currentTotal, previousTotal)
    );
  }

  private List<TrainingSession> completedSessions() {
    return sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(currentUser.id(), SessionStatus.COMPLETED, Pageable.unpaged()).getContent();
  }

  private ExerciseHistoryItemDto toHistoryItem(TrainingSession session, String exerciseId) {
    var nextTarget = nextTargetService.getForSession(session);
    var summary = summaryService.summarize(session, nextTarget);
    var benchmark = summary.benchmarkResult();
    return new ExerciseHistoryItemDto(
        session.getId(),
        session.getCompletedAt(),
        session.getTemplateName(),
        exerciseId,
        exerciseName(session, exerciseId),
        exercisePlannedText(session, exerciseId),
        exerciseCompletedText(session, exerciseId),
        exerciseTarget(nextTarget, exerciseId).classification(),
        exerciseTarget(nextTarget, exerciseId).targetText(),
        summary.prLabels(),
        benchmark != null && benchmark.recorded()
    );
  }

  private ExerciseTargetView exerciseTarget(com.densitycoach.nexttargets.NextTarget nextTarget, String exerciseId) {
    return nextTarget.getExerciseTargets().stream()
        .filter(item -> item.getExerciseId().equals(exerciseId))
        .findFirst()
        .map(item -> new ExerciseTargetView(item.getClassification(), item.getTargetText()))
        .orElse(new ExerciseTargetView(nextTarget.getClassification(), nextTarget.getTargetText()));
  }

  private boolean hasExercise(TrainingSession session, String exerciseId) {
    return session.getPlannedSets().stream().anyMatch(set -> set.getExerciseId().equals(exerciseId));
  }

  private String exerciseName(TrainingSession session, String exerciseId) {
    return session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .findFirst()
        .map(set -> set.getExerciseName())
        .orElse("Exercise");
  }

  private String exercisePlannedText(TrainingSession session, String exerciseId) {
    var sets = session.getPlannedSets().stream().filter(set -> set.getExerciseId().equals(exerciseId)).toList();
    if (sets.isEmpty()) {
      return "No planned sets";
    }
    var first = sets.get(0);
    return sets.size() + "x" + first.getTargetValue() + " " + first.getTargetUnit();
  }

  private String exerciseCompletedText(TrainingSession session, String exerciseId) {
    var logs = session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .toList();
    if (logs.isEmpty()) {
      return "No sets logged";
    }
    return logs.stream()
        .collect(java.util.stream.Collectors.groupingBy(
            log -> log.getCompletedValue() + loadSuffix(log.getLoadKg(), log.isUsedBodyweightFallback()),
            java.util.LinkedHashMap::new,
            java.util.stream.Collectors.counting()
        ))
        .entrySet().stream()
        .map(entry -> entry.getValue() + "x" + entry.getKey())
        .reduce((left, right) -> left + " + " + right)
        .orElse("No sets logged");
  }

  private String loadSuffix(Double loadKg, boolean usedBodyweightFallback) {
    if (usedBodyweightFallback) {
      return " BW";
    }
    if (loadKg == null) {
      return "";
    }
    return " +" + (loadKg % 1 == 0 ? loadKg.intValue() : loadKg) + "kg";
  }

  private int plannedReps(TrainingSession session, String exerciseId) {
    return session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .mapToInt(set -> set.getTargetValue())
        .sum();
  }

  private int completedReps(TrainingSession session, String exerciseId) {
    return session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .mapToInt(log -> log.getStatus() == SetLogStatus.SKIPPED ? 0 : log.getCompletedValue())
        .sum();
  }

  private int weightedReps(TrainingSession session, String exerciseId) {
    return session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .filter(log -> log.getLoadKg() != null && log.getLoadKg() > 0 && !log.isUsedBodyweightFallback())
        .mapToInt(log -> log.getStatus() == SetLogStatus.SKIPPED ? 0 : log.getCompletedValue())
        .sum();
  }

  private String trendText(int currentTotal, int previousTotal) {
    if (previousTotal == 0) {
      return "First recorded session";
    }
    var change = ((currentTotal - previousTotal) * 100.0) / previousTotal;
    return (change >= 0 ? "+" : "") + Math.round(change * 10.0) / 10.0 + "% vs previous";
  }

  private record ExerciseTargetView(
      com.densitycoach.nexttargets.NextTargetClassification classification,
      String targetText
  ) {
  }
}
