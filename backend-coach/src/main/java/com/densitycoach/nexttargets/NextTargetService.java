package com.densitycoach.nexttargets;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.NotFoundException;
import com.densitycoach.sessions.SetLog;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NextTargetService {
  private final NextTargetRepository repository;
  private final ProgressionSnapshotRepository snapshotRepository;
  private final BenchmarkEventRepository benchmarkEventRepository;
  private final CurrentUser currentUser;

  public NextTargetService(
      NextTargetRepository repository,
      ProgressionSnapshotRepository snapshotRepository,
      BenchmarkEventRepository benchmarkEventRepository,
      CurrentUser currentUser
  ) {
    this.repository = repository;
    this.snapshotRepository = snapshotRepository;
    this.benchmarkEventRepository = benchmarkEventRepository;
    this.currentUser = currentUser;
  }

  @Transactional
  public NextTarget save(NextTarget nextTarget) {
    return repository.save(nextTarget);
  }

  @Transactional
  public NextTarget save(NextTarget nextTarget, TrainingSession session) {
    var saved = repository.save(nextTarget);
    snapshotRepository.save(snapshot(saved, session, saved.getExerciseId(), plannedTargetText(session), completedResultText(session)));
    saved.getExerciseTargets().forEach(item -> {
      snapshotRepository.save(snapshot(
          item,
          session,
          item.getExerciseId(),
          plannedTargetText(session, item.getExerciseId()),
          completedResultText(session, item.getExerciseId())
      ));
      recordBenchmarkIfNeeded(session, item);
    });
    return saved;
  }

  @Transactional(readOnly = true)
  public NextTargetDto latest(String templateId) {
    var userId = currentUser.id();
    var nextTarget = templateId == null || templateId.isBlank()
        ? repository.findFirstByUserIdOrderByCreatedAtDesc(userId)
        : repository.findFirstByUserIdAndTemplateIdOrderByCreatedAtDesc(userId, templateId);

    return nextTarget.map(NextTargetDto::from)
        .orElseThrow(() -> new NotFoundException("No next target available yet"));
  }

  @Transactional(readOnly = true)
  public NextTarget ownedTarget(UUID id, String templateId) {
    return repository.findById(id).filter(target -> currentUser.id().equals(target.getUserId())
        && templateId.equals(target.getTemplateId()))
        .orElseThrow(() -> new NotFoundException("Recommendation not found"));
  }

  @Transactional(readOnly = true)
  public NextTarget getForSession(TrainingSession session) {
    return repository.findByUserIdAndGeneratedFromSessionId(currentUser.id(), session.getId())
        .orElseThrow(() -> new NotFoundException("No summary target found for session: " + session.getId()));
  }

  @Transactional(readOnly = true)
  public ProgressionSnapshotDto snapshotFor(UUID sessionId, String exerciseId) {
    return snapshotRepository.findBySessionIdAndExerciseId(sessionId, exerciseId).map(ProgressionSnapshot::toDto).orElse(null);
  }

  @Transactional(readOnly = true)
  public boolean hasActiveBenchmarkCooldown(UUID userId, String movementFamily) {
    return benchmarkEventRepository.existsByUserIdAndMovementFamilyAndCooldownUntilAfter(userId, movementFamily, Instant.now());
  }

  private ProgressionSnapshot snapshot(
      NextTarget target,
      TrainingSession session,
      String exerciseId,
      String previousTargetText,
      String completedResultText
  ) {
    var relevantLogs = relevantLogs(session, exerciseId);
    return new ProgressionSnapshot(
        session.getId(),
        session.getTemplateId(),
        exerciseId,
        previousTargetText,
        completedResultText,
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.COMPLETED).count(),
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.FAILED).count(),
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.SKIPPED).count(),
        session.getRpe(),
        session.getJointStress() == null ? null : session.getJointStress().name(),
        session.getEnergy() == null ? null : session.getEnergy().name(),
        relevantLogs.stream().mapToInt(SetLog::getCompletedValue).sum(),
        null,
        target.getClassification(),
        target.getDecision(),
        target.getReason(),
        "progression-v2"
    );
  }

  private ProgressionSnapshot snapshot(
      NextTargetItem item,
      TrainingSession session,
      String exerciseId,
      String previousTargetText,
      String completedResultText
  ) {
    var relevantLogs = relevantLogs(session, exerciseId);
    return new ProgressionSnapshot(
        session.getId(),
        session.getTemplateId(),
        exerciseId,
        previousTargetText,
        completedResultText,
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.COMPLETED).count(),
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.FAILED).count(),
        relevantLogs.stream().filter(log -> log.getStatus() == SetLogStatus.SKIPPED).count(),
        session.getRpe(),
        session.getJointStress() == null ? null : session.getJointStress().name(),
        session.getEnergy() == null ? null : session.getEnergy().name(),
        relevantLogs.stream().mapToInt(SetLog::getCompletedValue).sum(),
        null,
        item.getClassification(),
        item.getDecision(),
        item.getReason(),
        "progression-v2"
    );
  }

  private List<SetLog> relevantLogs(TrainingSession session, String exerciseId) {
    return "SESSION".equals(exerciseId) || exerciseId == null || exerciseId.isBlank()
        ? session.getSetLogs()
        : session.getSetLogs().stream().filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId)).toList();
  }

  private String plannedTargetText(TrainingSession session) {
    return session.getPlannedSets().stream()
        .collect(java.util.stream.Collectors.groupingBy(
            set -> set.getExerciseName() + "|" + set.getTargetValue() + "|" + set.getTargetUnit(),
            LinkedHashMap::new,
            java.util.stream.Collectors.counting()
        ))
        .entrySet().stream()
        .map(entry -> {
          var parts = entry.getKey().split("\\|");
          return parts[0] + ": " + entry.getValue() + " sets x " + parts[1] + " " + parts[2];
        })
        .reduce((left, right) -> left + " / " + right)
        .orElse("No planned work");
  }

  private String plannedTargetText(TrainingSession session, String exerciseId) {
    return session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .findFirst()
        .map(first -> session.getPlannedSets().stream().filter(set -> set.getExerciseId().equals(exerciseId)).count()
            + " sets x " + first.getTargetValue() + " " + first.getTargetUnit())
        .orElse("No planned work");
  }

  private String completedResultText(TrainingSession session) {
    if (session.getSetLogs().isEmpty()) {
      return "No sets logged";
    }
    Map<String, String> names = new LinkedHashMap<>();
    session.getPlannedSets().forEach(set -> names.putIfAbsent(set.getExerciseId(), set.getExerciseName()));
    return names.entrySet().stream()
        .map(entry -> entry.getValue() + ": " + completedResultText(session, entry.getKey()))
        .reduce((left, right) -> left + " + " + right)
        .orElse("No sets logged");
  }

  private String completedResultText(TrainingSession session, String exerciseId) {
    var logs = session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId))
        .toList();
    if (logs.isEmpty()) {
      return "No sets logged";
    }
    return logs.stream()
        .collect(java.util.stream.Collectors.groupingBy(
            log -> log.getCompletedValue() + loadSuffix(log),
            LinkedHashMap::new,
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

  private void recordBenchmarkIfNeeded(TrainingSession session, NextTargetItem item) {
    if (item.getBenchmarkCooldownDays() == null) {
      return;
    }
    var plannedSet = session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(item.getExerciseId()))
        .findFirst();
    if (plannedSet.isEmpty()) {
      return;
    }
    var now = Instant.now();
    benchmarkEventRepository.save(new BenchmarkEvent(
        session.getUserId(),
        session.getId(),
        item.getExerciseId(),
        item.getExerciseName(),
        plannedSet.get().getExerciseFamily(),
        "QUALITY_DENSITY",
        plannedTargetText(session, item.getExerciseId()),
        completedResultText(session, item.getExerciseId()),
        now,
        now.plus(Duration.ofDays(item.getBenchmarkCooldownDays()))
    ));
  }
}
