package com.densitycoach.progress;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProgressService {
  private final TrainingSessionRepository sessionRepository;
  private final NextTargetService nextTargetService;
  private final CurrentUser currentUser;

  public ProgressService(
      TrainingSessionRepository sessionRepository,
      NextTargetService nextTargetService,
      CurrentUser currentUser
  ) {
    this.sessionRepository = sessionRepository;
    this.nextTargetService = nextTargetService;
    this.currentUser = currentUser;
  }

  @Transactional(readOnly = true)
  public ProgressOverviewDto overview() {
    var sessions = completedSessions();
    var completedSets = countLogs(sessions, SetLogStatus.COMPLETED);
    var failedSets = countLogs(sessions, SetLogStatus.FAILED);
    var skippedSets = countLogs(sessions, SetLogStatus.SKIPPED);
    var loggedSets = completedSets + failedSets + skippedSets;
    var totalPlannedSets = sessions.stream().mapToInt(session -> session.getPlannedSets().size()).sum();
    var totalCompletedReps = sessions.stream()
        .flatMap(session -> session.getSetLogs().stream())
        .filter(log -> log.getStatus() != SetLogStatus.SKIPPED)
        .filter(log -> log.getPlannedSet().getTargetUnit() == com.densitycoach.templates.TargetUnit.REPS)
        .mapToInt(log -> log.getCompletedValue())
        .sum();
    var adherence = totalPlannedSets == 0 ? 0.0 : Math.round((loggedSets * 10000.0) / totalPlannedSets) / 100.0;
    var latest = sessions.isEmpty() ? null : nextTargetService.getForSession(sessions.get(0));
    var latestClassification = latest == null ? "NO_DATA" : latest.getClassification().name();
    var recoveryFlag = recoveryFlag(failedSets, skippedSets, sessions);

    return new ProgressOverviewDto(
        sessions.size(),
        completedSets,
        failedSets,
        skippedSets,
        totalCompletedReps,
        adherence,
        streakDays(sessions),
        latestClassification,
        recoveryFlag,
        List.of(
            new ProgressMetricDto("Volume", String.valueOf(totalCompletedReps), "completed reps logged"),
            new ProgressMetricDto("Logging completeness", adherence + "%", "logged sets vs planned sets"),
            new ProgressMetricDto("Streak", streakDays(sessions) + "d", "consecutive training days"),
            new ProgressMetricDto("Recovery", recoveryFlag, "based on recent hard signals")
        )
    );
  }

  @Transactional(readOnly = true)
  public ExerciseProgressDto exercise(String exerciseId) {
    var sessions = completedSessions().stream()
        .filter(session -> session.getPlannedSets().stream().anyMatch(set -> set.getExerciseId().equals(exerciseId)))
        .toList();

    if (sessions.isEmpty()) {
      return new ExerciseProgressDto(exerciseId, "Exercise", 0, 0, 0, 0, 0, 0, 0, "No target yet", "No completed sessions yet");
    }

    var latest = sessions.get(0);
    var previous = sessions.size() > 1 ? sessions.get(1) : null;
    var latestReps = completedReps(latest, exerciseId);
    var previousReps = previous == null ? 0 : completedReps(previous, exerciseId);
    var best = sessions.stream().mapToInt(session -> completedReps(session, exerciseId)).max().orElse(0);
    var total = sessions.stream().mapToInt(session -> completedReps(session, exerciseId)).sum();
    var failed = sessions.stream().mapToInt(session -> countExerciseLogs(session, exerciseId, SetLogStatus.FAILED)).sum();
    var skipped = sessions.stream().mapToInt(session -> countExerciseLogs(session, exerciseId, SetLogStatus.SKIPPED)).sum();
    var nextTarget = nextTargetService.getForSession(latest);
    var item = nextTarget.getExerciseTargets().stream()
        .filter(target -> target.getExerciseId().equals(exerciseId))
        .findFirst();

    return new ExerciseProgressDto(
        exerciseId,
        exerciseName(latest, exerciseId),
        sessions.size(),
        total,
        best,
        latestReps,
        previousReps,
        failed,
        skipped,
        item.map(com.densitycoach.nexttargets.NextTargetItem::getTargetText).orElse(nextTarget.getTargetText()),
        trendText(latestReps, previousReps)
    );
  }

  private List<TrainingSession> completedSessions() {
    return sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(currentUser.id(), SessionStatus.COMPLETED, Pageable.unpaged())
        .getContent();
  }

  private int countLogs(List<TrainingSession> sessions, SetLogStatus status) {
    return sessions.stream()
        .flatMap(session -> session.getSetLogs().stream())
        .mapToInt(log -> log.getStatus() == status ? 1 : 0)
        .sum();
  }

  private int completedReps(TrainingSession session, String exerciseId) {
    return session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .filter(log -> log.getStatus() != SetLogStatus.SKIPPED)
        .mapToInt(log -> log.getCompletedValue())
        .sum();
  }

  private int countExerciseLogs(TrainingSession session, String exerciseId, SetLogStatus status) {
    return (int) session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .filter(log -> log.getStatus() == status)
        .count();
  }

  private String exerciseName(TrainingSession session, String exerciseId) {
    return session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .findFirst()
        .map(set -> set.getExerciseName())
        .orElse("Exercise");
  }

  private int streakDays(List<TrainingSession> sessions) {
    var days = sessions.stream()
        .filter(session -> session.getCompletedAt() != null)
        .map(session -> LocalDate.ofInstant(session.getCompletedAt(), ZoneOffset.UTC))
        .distinct()
        .sorted(Comparator.reverseOrder())
        .toList();
    if (days.isEmpty()) {
      return 0;
    }
    var streak = 1;
    var cursor = days.get(0);
    for (int index = 1; index < days.size(); index++) {
      if (!days.get(index).equals(cursor.minusDays(1))) {
        break;
      }
      streak++;
      cursor = days.get(index);
    }
    return streak;
  }

  private String recoveryFlag(int failedSets, int skippedSets, List<TrainingSession> sessions) {
    var recentHighRpe = sessions.stream().limit(3).anyMatch(session -> session.getRpe() != null && session.getRpe() >= 9);
    if (recentHighRpe || failedSets + skippedSets >= 6) {
      return "Watch recovery";
    }
    if (sessions.isEmpty()) {
      return "Start logging";
    }
    return "Ready";
  }

  private String trendText(int latest, int previous) {
    if (previous == 0) {
      return latest == 0 ? "No logged reps yet" : "First recorded result";
    }
    var change = ((latest - previous) * 100.0) / previous;
    return (change >= 0 ? "+" : "") + Math.round(change * 10.0) / 10.0 + "% vs previous";
  }
}
