package com.densitycoach.summaries;

import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetDto;
import com.densitycoach.nexttargets.NextTargetItemDto;
import com.densitycoach.nexttargets.ProgressionSnapshotDto;
import com.densitycoach.nexttargets.ProgressionSnapshotRepository;
import com.densitycoach.sessions.SetLog;
import com.densitycoach.sessions.SetLogDto;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.PlannedSet;
import com.densitycoach.templates.TargetUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class SessionSummaryService {
  private final ProgressionSnapshotRepository snapshotRepository;

  public SessionSummaryService(ProgressionSnapshotRepository snapshotRepository) {
    this.snapshotRepository = snapshotRepository;
  }

  public SessionSummaryDto summarize(TrainingSession session, NextTarget nextTarget) {
    return new SessionSummaryDto(
        session.getId(),
        session.getTemplateName(),
        mainExercise(session),
        plannedTargetText(session),
        completedResultText(session),
        totals(session),
        session.getSetLogs().stream().map(SetLogDto::from).toList(),
        blocksSummary(session),
        session.getRpe(),
        session.getJointStress() == null ? null : session.getJointStress().name(),
        session.getEnergy() == null ? null : session.getEnergy().name(),
        session.getDifficulty(),
        session.getNotes(),
        benchmarkResult(session),
        prLabels(session),
        nextTargetDto(session, nextTarget)
    );
  }

  public HistorySessionDto toHistoryItem(TrainingSession session, NextTarget nextTarget) {
    var benchmark = benchmarkResult(session);
    return new HistorySessionDto(
        session.getId(),
        session.getCompletedAt(),
        session.getTemplateName(),
        mainExerciseId(session),
        mainExercise(session),
        plannedTargetText(session),
        completedResultText(session),
        nextTarget.getClassification(),
        nextTarget.getTargetText(),
        prLabels(session),
        benchmark != null && benchmark.recorded(), session.getWorkoutMode()
    );
  }

  private String mainExercise(TrainingSession session) {
    return session.getPlannedSets().isEmpty() ? "Planned block" : session.getPlannedSets().get(0).getExerciseName();
  }

  private String mainExerciseId(TrainingSession session) {
    return session.getPlannedSets().isEmpty() ? "" : session.getPlannedSets().get(0).getExerciseId();
  }

  private String plannedTargetText(TrainingSession session) {
    Map<String, Integer> groups = new LinkedHashMap<>();
    session.getPlannedSets().forEach(set -> {
      var key = set.getExerciseName() + "|" + set.getTargetValue() + "|" + set.getTargetUnit();
      groups.put(key, groups.getOrDefault(key, 0) + 1);
    });

    return groups.entrySet().stream()
        .map(entry -> {
          var parts = entry.getKey().split("\\|", -1);
          return parts[0] + ": " + entry.getValue() + " sets x " + parts[1] + " " + parts[2];
        })
        .reduce((left, right) -> left + " / " + right)
        .orElse("No planned sets");
  }

  private String plannedTargetText(TrainingSession session, String exerciseId) {
    var plannedSets = session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .toList();
    if (plannedSets.isEmpty()) {
      return "No planned sets";
    }
    var first = plannedSets.get(0);
    return plannedSets.size() + " sets x " + first.getTargetValue() + " " + first.getTargetUnit();
  }

  private String completedResultText(TrainingSession session) {
    if (session.getSetLogs().isEmpty()) {
      return "No sets logged";
    }

    Map<String, Integer> groups = new LinkedHashMap<>();
    session.getSetLogs().forEach(log -> {
      var unit = log.getPlannedSet().getTargetUnit();
      var key = log.getPlannedSet().getExerciseName() + "|" + log.getCompletedValue() + "|" + unit + "|" + loadSuffix(log);
      groups.put(key, groups.getOrDefault(key, 0) + 1);
    });

    return groups.entrySet().stream()
        .map(entry -> {
          var parts = entry.getKey().split("\\|", -1);
          return parts[0] + ": " + entry.getValue() + "x" + parts[1] + " " + parts[2] + parts[3];
        })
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

    Map<String, Integer> groups = new LinkedHashMap<>();
    logs.forEach(log -> {
      var unit = log.getPlannedSet().getTargetUnit();
      var key = log.getCompletedValue() + "|" + unit + "|" + loadSuffix(log);
      groups.put(key, groups.getOrDefault(key, 0) + 1);
    });

    return groups.entrySet().stream()
        .map(entry -> {
          var parts = entry.getKey().split("\\|", -1);
          return entry.getValue() + "x" + parts[0] + " " + parts[1] + parts[2];
        })
        .reduce((left, right) -> left + " + " + right)
        .orElse("No sets logged");
  }

  private SessionTotalsDto totals(TrainingSession session) {
    var planned = totalByUnit(session.getPlannedSets().stream()
        .map(set -> new UnitValue(set.getTargetUnit(), set.getTargetValue()))
        .toList());
    var completed = totalByUnit(session.getSetLogs().stream()
        .map(log -> new UnitValue(log.getPlannedSet().getTargetUnit(), log.getCompletedValue()))
        .toList());
    var completedSets = countByStatus(session, SetLogStatus.COMPLETED);
    var failedSets = countByStatus(session, SetLogStatus.FAILED);
    var skippedSets = countByStatus(session, SetLogStatus.SKIPPED);
    var totalPlannedReps = session.getPlannedSets().stream()
        .filter(set -> set.getTargetUnit() == TargetUnit.REPS)
        .mapToInt(PlannedSet::getTargetValue)
        .sum();
    var totalCompletedReps = session.getSetLogs().stream()
        .filter(log -> log.getPlannedSet().getTargetUnit() == TargetUnit.REPS)
        .mapToInt(SetLog::getCompletedValue)
        .sum();

    return new SessionTotalsDto(
        planned,
        completed,
        totalPlannedReps,
        totalCompletedReps,
        completedSets,
        failedSets,
        skippedSets
    );
  }

  private List<BlockSummaryDto> blocksSummary(TrainingSession session) {
    Map<String, List<PlannedSet>> blocks = new LinkedHashMap<>();
    session.getPlannedSets().forEach(set -> blocks.computeIfAbsent(set.getExerciseId(), ignored -> new java.util.ArrayList<>()).add(set));

    return blocks.entrySet().stream()
        .map(entry -> {
          var plannedSets = entry.getValue();
          var firstSet = plannedSets.get(0);
          var logs = session.getSetLogs().stream()
              .filter(log -> log.getPlannedSet().getExerciseId().equals(entry.getKey()))
              .toList();
          return new BlockSummaryDto(
              entry.getKey(),
              firstSet.getExerciseName(),
              plannedSets.size(),
              logs.size(),
              firstSet.getTargetValue(),
              firstSet.getTargetUnit(),
              logs.stream().mapToInt(SetLog::getCompletedValue).sum(),
              logs.stream().filter(log -> log.getStatus() == SetLogStatus.COMPLETED).count(),
              logs.stream().filter(log -> log.getStatus() == SetLogStatus.FAILED).count(),
              logs.stream().filter(log -> log.getStatus() == SetLogStatus.SKIPPED).count()
          );
        })
        .toList();
  }

  private long countByStatus(TrainingSession session, SetLogStatus status) {
    return session.getSetLogs().stream().filter(log -> log.getStatus() == status).count();
  }

  private List<VolumeTotalDto> totalByUnit(List<UnitValue> values) {
    Map<TargetUnit, Integer> totals = new LinkedHashMap<>();
    values.forEach(value -> totals.put(value.unit(), totals.getOrDefault(value.unit(), 0) + value.value()));
    return totals.entrySet().stream().map(entry -> new VolumeTotalDto(entry.getKey(), entry.getValue())).toList();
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

  private BenchmarkResultDto benchmarkResult(TrainingSession session) {
    var mainSets = session.getPlannedSets().stream()
        .filter(PlannedSet::isBenchmarkEligible)
        .toList();
    if (mainSets.isEmpty()) {
      return null;
    }

    var matchingLogs = session.getSetLogs().stream()
        .filter(log -> mainSets.stream().anyMatch(set -> set.getId().equals(log.getPlannedSet().getId())))
        .toList();
    var completedFullSets = matchingLogs.stream()
        .filter(log -> log.getStatus() == SetLogStatus.COMPLETED)
        .count();
    if (completedFullSets < Math.ceil(mainSets.size() * 0.9)) {
      return null;
    }

    return new BenchmarkResultDto(
        true,
        "QUALITY_DENSITY",
        plannedTargetText(session),
        completedResultText(session),
        "New benchmark recorded. Avoid repeating this exact benchmark for 10-14 days."
    );
  }

  private List<String> prLabels(TrainingSession session) {
    var labels = new java.util.ArrayList<String>();
    var sessionTotals = totals(session);
    if (sessionTotals.totalCompletedReps() > 0) {
      labels.add("VOLUME_PR");
    }
    if (sessionTotals.totalPlannedReps() > 0
        && sessionTotals.totalCompletedReps() >= sessionTotals.totalPlannedReps()
        && sessionTotals.failedSets() == 0
        && sessionTotals.skippedSets() == 0) {
      labels.add("BEST_COMPLETION_AT_TARGET");
      labels.add("DENSITY_PR");
    }
    if (session.getSetLogs().stream().anyMatch(log -> log.getLoadKg() != null && log.getLoadKg() > 0)) {
      labels.add("LOAD_PR");
    }
    return labels;
  }

  private record UnitValue(TargetUnit unit, int value) {
  }

  private NextTargetDto nextTargetDto(TrainingSession session, NextTarget nextTarget) {
    var exerciseTargets = nextTarget.getExerciseTargets().stream()
        .map(item -> NextTargetItemDto.from(item).withSnapshot(snapshot(
            session,
            item.getExerciseId(),
            plannedTargetText(session, item.getExerciseId()),
            completedResultText(session, item.getExerciseId()),
            item.getClassification(),
            item.getDecision(),
            item.getReason()
        )))
        .toList();
    return NextTargetDto.from(nextTarget).withSnapshot(
        snapshot(
            session,
            nextTarget.getExerciseId(),
            nextTarget.getTargetText(),
            completedResultText(session),
            nextTarget.getClassification(),
            nextTarget.getDecision(),
            nextTarget.getReason()
        ),
        exerciseTargets
    );
  }

  private ProgressionSnapshotDto snapshot(
      TrainingSession session,
      String exerciseId,
      String previousTargetText,
      String completedResultText,
      com.densitycoach.nexttargets.NextTargetClassification classification,
      com.densitycoach.nexttargets.ProgressionDecision decision,
      String reason
  ) {
    var persisted = snapshotRepository.findBySessionIdAndExerciseId(session.getId(), exerciseId);
    if (persisted.isPresent()) {
      return persisted.get().toDto();
    }
    var relevantLogs = "SESSION".equals(exerciseId) || exerciseId == null || exerciseId.isBlank()
        ? session.getSetLogs()
        : session.getSetLogs().stream().filter(log -> log.getPlannedSet().getExerciseId().equals(exerciseId)).toList();
    var totalVolume = relevantLogs.stream().mapToInt(SetLog::getCompletedValue).sum();
    return new ProgressionSnapshotDto(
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
        totalVolume,
        null,
        classification,
        decision,
        reason,
        "progression-v2"
    );
  }
}
