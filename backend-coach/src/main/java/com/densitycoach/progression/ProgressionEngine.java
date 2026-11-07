package com.densitycoach.progression;

import com.densitycoach.nexttargets.BenchmarkEventRepository;
import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetItem;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.sessions.EnergyLevel;
import com.densitycoach.sessions.JointStress;
import com.densitycoach.sessions.PlannedSet;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.SetLog;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.TargetUnit;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

@Component
public class ProgressionEngine {
  private static final int BENCHMARK_COOLDOWN_DAYS = 10;

  private final TrainingSessionRepository sessionRepository;
  private final BenchmarkEventRepository benchmarkEventRepository;
  private final SessionEvaluationService evaluationService = new SessionEvaluationService();
  private final ProgressionClassifier classifier = new ProgressionClassifier();
  private final ProgressionDecisionService decisionService = new ProgressionDecisionService();
  private final TargetGenerator targetGenerator = new TargetGenerator();
  private final ExplanationBuilder explanationBuilder = new ExplanationBuilder();

  public ProgressionEngine() {
    this(null, null);
  }

  @Autowired
  public ProgressionEngine(TrainingSessionRepository sessionRepository, BenchmarkEventRepository benchmarkEventRepository) {
    this.sessionRepository = sessionRepository;
    this.benchmarkEventRepository = benchmarkEventRepository;
  }

  public NextTarget generateNextTarget(TrainingSession session) {
    if (session.getWorkoutMode() == com.densitycoach.training.WorkoutMode.STRENGTH) {
      return new com.densitycoach.training.StrengthProgression().generate(session);
    }
    if (session.getPlannedSets().isEmpty()) {
      return createTarget(
          session,
          "",
          "Planned block",
          NextTargetClassification.FAILED,
          ProgressionDecision.REPEAT,
          "Repeat the planned session",
          "Add planned work before progressing",
          "No planned sets were available, so the next target stays conservative.",
          null,
          0.55
      );
    }

    var groupedSets = plannedSetsByExercise(session);
    var exerciseItems = new ArrayList<NextTargetItem>();
    var displayOrder = 1;
    for (var plannedSets : groupedSets.values()) {
      var first = plannedSets.get(0);
      var evaluation = evaluationService.evaluate(plannedSets, mainSetLogs(session, plannedSets), session);
      var history = historySignal(session, first);
      var classification = classifier.classify(evaluation, history);
      var decision = decisionService.decide(evaluation, history, classification);
      var generatedTarget = targetGenerator.generate(evaluation, history, classification, decision);
      var explanation = explanationBuilder.perExercise(first.getExerciseName(), evaluation, history, classification, decision);
      var item = new NextTargetItem(
          first.getExerciseId(),
          first.getExerciseName(),
          classification,
          decision,
          generatedTarget.targetText(),
          generatedTarget.progressionLever(),
          explanation,
          safetyNote(evaluation),
          confidence(evaluation, history),
          displayOrder++
      );
      item.setTrustDetails(
          explanation,
          whyDetails(first.getExerciseName(), evaluation, history, decision, explanation),
          benchmarkCooldownDays(session, first, evaluation, history, classification)
      );
      exerciseItems.add(item);
    }

    var overall = exerciseItems.stream()
        .max(Comparator.comparingInt(item -> classificationRisk(item.getClassification())))
        .orElseThrow();
    var targetText = exerciseItems.size() == 1
        ? exerciseItems.get(0).getTargetText()
        : exerciseItems.stream()
            .map(item -> item.getExerciseName() + ": " + item.getTargetText())
            .reduce((left, right) -> left + " / " + right)
            .orElse(overall.getTargetText());
    var confidence = exerciseItems.stream().mapToDouble(NextTargetItem::getConfidence).min().orElse(0.7);
    var overallExplanation = exerciseItems.size() == 1
        ? overall.getExplanation()
        : explanationBuilder.overall(overall);
    var target = createTarget(
        session,
        "SESSION",
        "Overall session",
        overall.getClassification(),
        overall.getDecision(),
        targetText,
        overall.getProgressionLever(),
        overallExplanation,
        overall.getSafetyNote(),
        confidence
    );
    target.setTrustDetails(
        overallExplanation,
        "Limiting exercise: " + overall.getExerciseName() + ". " + overall.getWhyThisTarget(),
        overall.getBenchmarkCooldownDays()
    );
    exerciseItems.forEach(target::addExerciseTarget);
    return target;
  }

  private LinkedHashMap<String, List<PlannedSet>> plannedSetsByExercise(TrainingSession session) {
    var groups = new LinkedHashMap<String, List<PlannedSet>>();
    session.getPlannedSets().stream()
        .sorted(Comparator.comparingInt(PlannedSet::getSessionOrder))
        .forEach(set -> groups.computeIfAbsent(set.getExerciseId(), ignored -> new ArrayList<>()).add(set));
    return groups;
  }

  private List<SetLog> mainSetLogs(TrainingSession session, List<PlannedSet> plannedSets) {
    return session.getSetLogs().stream()
        .filter(log -> plannedSets.stream().anyMatch(set -> matchesPlannedSet(set, log.getPlannedSet())))
        .sorted(Comparator.comparingInt(log -> log.getPlannedSet().getSessionOrder()))
        .toList();
  }

  private boolean matchesPlannedSet(PlannedSet expected, PlannedSet actual) {
    return expected == actual || (expected.getId() != null && expected.getId().equals(actual.getId()));
  }

  private HistorySignal historySignal(TrainingSession session, PlannedSet plannedSet) {
    if (sessionRepository == null || session.getUserId() == null || session.getId() == null) {
      return HistorySignal.empty();
    }
    var recentSessions = sessionRepository.findRecentByUserIdAndStatusAndExerciseId(
        session.getUserId(),
        SessionStatus.COMPLETED,
        plannedSet.getExerciseId(),
        session.getId(),
        PageRequest.of(0, 5)
    ).getContent();
    var recentClassifications = recentSessions.stream()
        .map(this::sessionClassificationFromLatestTargetFallback)
        .toList();
    var cleanSessions = recentSessions.stream()
        .map(previous -> evaluationService.evaluate(
            previous.getPlannedSets().stream()
                .filter(set -> set.getExerciseId().equals(plannedSet.getExerciseId()))
                .toList(),
            previous.getSetLogs().stream()
                .filter(log -> log.getPlannedSet().getExerciseId().equals(plannedSet.getExerciseId()))
                .toList(),
            previous
        ))
        .filter(SessionEvaluation::cleanCompletion)
        .count();
    var highJointStressCount = recentSessions.stream()
        .filter(previous -> previous.getJointStress() == JointStress.HIGH)
        .count();
    var cooldownActive = benchmarkEventRepository != null
        && benchmarkEventRepository.existsByUserIdAndMovementFamilyAndCooldownUntilAfter(
            session.getUserId(),
            plannedSet.getExerciseFamily(),
            Instant.now()
        );
    return HistorySignal.from(recentClassifications, cleanSessions, highJointStressCount, cooldownActive);
  }

  private NextTargetClassification sessionClassificationFromLatestTargetFallback(TrainingSession session) {
    var evaluation = evaluationService.evaluate(session.getPlannedSets(), session.getSetLogs(), session);
    return classifier.classify(evaluation, HistorySignal.empty());
  }

  private String safetyNote(SessionEvaluation evaluation) {
    if (evaluation.highJointStress()) {
      return "High joint stress makes the next target conservative.";
    }
    if (evaluation.highRpe()) {
      return "High RPE makes the next target conservative.";
    }
    if (evaluation.benchmarkCooldownActive()) {
      return "Recent benchmark work keeps the next target conservative.";
    }
    return null;
  }

  private double confidence(SessionEvaluation evaluation, HistorySignal history) {
    if (evaluation.logs().isEmpty()) {
      return 0.72;
    }
    if (history.hasTrend()) {
      return 0.91;
    }
    if (evaluation.loadFallback()) {
      return 0.86;
    }
    return 0.88;
  }

  private Integer benchmarkCooldownDays(
      TrainingSession session,
      PlannedSet plannedSet,
      SessionEvaluation evaluation,
      HistorySignal history,
      NextTargetClassification classification
  ) {
    if (history.benchmarkCooldownActive()) {
      return BENCHMARK_COOLDOWN_DAYS;
    }
    var highEffort = session.getRpe() != null && session.getRpe() >= 9;
    var riskyResult = classification == NextTargetClassification.HARD || classification == NextTargetClassification.FAILED;
    return plannedSet.isBenchmarkEligible() && (highEffort || riskyResult) ? BENCHMARK_COOLDOWN_DAYS : null;
  }

  private String whyDetails(
      String exerciseName,
      SessionEvaluation evaluation,
      HistorySignal history,
      ProgressionDecision decision,
      String explanation
  ) {
    return exerciseName + " logged " + evaluation.loggedSets() + " of " + evaluation.totalSets() + " planned sets. "
        + "Full target sets: " + evaluation.fullSets() + ". "
        + "Drop-off: " + evaluation.maxDrop() + ". "
        + (evaluation.rpe() == null ? "RPE was not provided. " : "RPE was " + evaluation.rpe() + ". ")
        + (evaluation.jointStress() == null ? "Joint stress was not provided. " : "Joint stress was " + evaluation.jointStress() + ". ")
        + (evaluation.energy() == null ? "Energy was not provided. " : "Energy was " + evaluation.energy() + ". ")
        + history.description()
        + "Decision: " + decision + ". " + explanation;
  }

  private int classificationRisk(NextTargetClassification classification) {
    return switch (classification) {
      case FAILED, DELOAD -> 5;
      case HARD -> 4;
      case NORMAL -> 3;
      case EASY -> 2;
    };
  }

  private NextTarget createTarget(
      TrainingSession session,
      String exerciseId,
      String exerciseName,
      NextTargetClassification classification,
      ProgressionDecision decision,
      String targetText,
      String progressionLever,
      String explanation,
      String safetyNote,
      double confidence
  ) {
    return new NextTarget(
        session.getTemplateId(),
        session.getTemplateName(),
        exerciseId,
        exerciseName,
        classification,
        decision,
        targetText,
        progressionLever,
        explanation,
        safetyNote,
        confidence,
        session.getId(),
        session.getUserId()
    );
  }

  private static class SessionEvaluationService {
    SessionEvaluation evaluate(List<PlannedSet> plannedSets, List<SetLog> logs, TrainingSession session) {
      var totalSets = plannedSets.size();
      var first = plannedSets.isEmpty() ? null : plannedSets.get(0);
      var targetValue = first == null ? 0 : first.getTargetValue();
      var targetUnit = first == null ? TargetUnit.REPS : first.getTargetUnit();
      var completedValues = plannedSets.stream()
          .map(plannedSet -> logs.stream()
              .filter(log -> plannedSet == log.getPlannedSet()
                  || (plannedSet.getId() != null && plannedSet.getId().equals(log.getPlannedSet().getId())))
              .findFirst()
              .map(this::completedValue)
              .orElse(0))
          .toList();
      var fullSets = (int) completedValues.stream().filter(value -> value >= targetValue).count();
      var minCompleted = completedValues.stream().min(Integer::compareTo).orElse(0);
      var totalCompleted = completedValues.stream().mapToInt(Integer::intValue).sum();
      var plannedVolume = Math.max(totalSets * Math.max(targetValue, 1), 1);
      var defaultLoad = first == null ? null : first.getDefaultLoadKg();
      return new SessionEvaluation(
          plannedSets,
          logs,
          totalSets,
          logs.size(),
          targetValue,
          targetUnit,
          fullSets,
          totalSets - fullSets,
          minCompleted,
          totalSets == 0 ? 0 : (double) fullSets / totalSets,
          totalCompleted / (double) plannedVolume,
          Math.max(targetValue - minCompleted, 0),
          totalCompleted,
          session.getRpe(),
          session.getJointStress(),
          session.getEnergy(),
          session.getProgressionMode(),
          session.getSessionIntent(),
          first == null ? ProgressionProfile.GENERAL : normalizeProfile(first.getProgressionProfile(), targetUnit, defaultLoad),
          defaultLoad,
          loadFallback(defaultLoad, logs),
          false
      );
    }

    private int completedValue(SetLog log) {
      return log.getStatus() == SetLogStatus.SKIPPED ? 0 : log.getCompletedValue();
    }

    private boolean loadFallback(Double defaultLoad, List<SetLog> logs) {
      return defaultLoad != null && defaultLoad > 0 && logs.stream()
          .anyMatch(log -> log.isUsedBodyweightFallback()
              || log.getLoadKg() == null
              || log.getLoadKg() < defaultLoad);
    }

    private ProgressionProfile normalizeProfile(ProgressionProfile profile, TargetUnit targetUnit, Double defaultLoad) {
      if (targetUnit == TargetUnit.SECONDS) {
        return ProgressionProfile.ISOMETRIC_HOLD;
      }
      if (defaultLoad != null && defaultLoad > 0) {
        return ProgressionProfile.WEIGHTED_ENDURANCE;
      }
      return switch (profile) {
        case DIPS -> ProgressionProfile.WEIGHTED_ENDURANCE;
        case PULL_UPS -> ProgressionProfile.BODYWEIGHT_ENDURANCE;
        case SPLIT_SQUATS -> ProgressionProfile.UNILATERAL_VOLUME;
        case GENERAL -> ProgressionProfile.DENSITY_REPS;
        default -> profile;
      };
    }
  }

  private static class ProgressionClassifier {
    NextTargetClassification classify(SessionEvaluation evaluation, HistorySignal history) {
      if (evaluation.totalSets() == 0 || evaluation.logs().isEmpty()) {
        return NextTargetClassification.FAILED;
      }
      if (history.twoFailedSessions() || evaluation.highRpe() || evaluation.highJointStress() || evaluation.completedRatio() < 0.5 || evaluation.volumeRatio() < 0.7 || evaluation.maxDrop() >= 3) {
        return NextTargetClassification.FAILED;
      }
      if (evaluation.missedSets() > 0 || evaluation.completedRatio() < 0.75 || evaluation.volumeRatio() < 0.85 || evaluation.maxDrop() >= 2 || evaluation.loadFallback() || history.twoHardSessions()) {
        return NextTargetClassification.HARD;
      }
      if (evaluation.cleanCompletion() && evaluation.canChangeVariation()) {
        return NextTargetClassification.EASY;
      }
      return NextTargetClassification.NORMAL;
    }
  }

  private static class ProgressionDecisionService {
    ProgressionDecision decide(SessionEvaluation evaluation, HistorySignal history, NextTargetClassification classification) {
      if (evaluation.loadFallback()) {
        return evaluation.completedRatio() < 0.75 || evaluation.highJointStress() ? ProgressionDecision.REDUCE_LOAD : ProgressionDecision.REPEAT;
      }
      if (history.highJointStressTwice() || classification == NextTargetClassification.FAILED && (evaluation.completedRatio() < 0.5 || evaluation.volumeRatio() < 0.7 || evaluation.maxDrop() >= 3)) {
        return ProgressionDecision.DELOAD;
      }
      if (classification == NextTargetClassification.FAILED || evaluation.highRpe() || evaluation.mildJointStress() || evaluation.lowEnergy() || history.twoHardSessions() || history.benchmarkCooldownActive()) {
        return ProgressionDecision.REPEAT;
      }
      if (classification == NextTargetClassification.EASY && evaluation.canChangeVariation()) {
        return ProgressionDecision.CHANGE_VARIATION;
      }
      if (evaluation.missedSets() > 0 || evaluation.cleanCompletion() || history.threeCleanSessions()) {
        return ProgressionDecision.PROGRESS;
      }
      return ProgressionDecision.REPEAT;
    }
  }

  private static class TargetGenerator {
    GeneratedTarget generate(SessionEvaluation evaluation, HistorySignal history, NextTargetClassification classification, ProgressionDecision decision) {
      if (evaluation.logs().isEmpty()) {
        return new GeneratedTarget(formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit()), "Log the first working set");
      }
      if (decision == ProgressionDecision.REDUCE_LOAD) {
        return new GeneratedTarget(weightedRepeatTarget(evaluation), "Reduce load before adding volume");
      }
      if (decision == ProgressionDecision.DELOAD) {
        return new GeneratedTarget(formatTarget(evaluation.totalSets(), Math.max(evaluation.targetValue() - 1, 1), evaluation.targetUnit()), "Reduce reps by 1");
      }
      if (decision == ProgressionDecision.REPEAT) {
        return new GeneratedTarget(formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit()), "Repeat the target");
      }
      if (decision == ProgressionDecision.CHANGE_VARIATION) {
        return new GeneratedTarget("Move to a harder " + evaluation.primarySet().getExerciseFamily() + " variation", "Move harder only after clean completion");
      }
      if (evaluation.missedSets() > 0) {
        var nextFullSets = Math.min(evaluation.totalSets(), evaluation.fullSets() + Math.max(1, (int) Math.ceil(evaluation.missedSets() / 2.0)));
        var remainingSets = evaluation.totalSets() - nextFullSets;
        var fallbackValue = Math.max(evaluation.minCompleted(), 1);
        return new GeneratedTarget(
            formatSplitTarget(nextFullSets, evaluation.targetValue(), remainingSets, fallbackValue, evaluation.targetUnit()),
            "Convert " + (nextFullSets - evaluation.fullSets()) + " sets into " + targetUnitText(evaluation.targetUnit(), evaluation.targetValue())
        );
      }
      return switch (targetType(evaluation)) {
        case TIME_TARGET -> new GeneratedTarget(formatTarget(evaluation.totalSets(), evaluation.targetValue() + 5, evaluation.targetUnit()), "Add 5 seconds per hold only after clean completion");
        case LOAD_TARGET -> new GeneratedTarget(formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit()) + " + small load increase", "Preserve reps and add load only after clean completion");
        case DENSITY_TARGET -> new GeneratedTarget(formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit()) + " with shorter rest", "Keep target and reduce rest density slightly");
        case VARIATION_TARGET -> new GeneratedTarget("Move to a harder " + evaluation.primarySet().getExerciseFamily() + " variation", "Move harder only after clean completion");
        case REP_TARGET, MIXED_TARGET -> new GeneratedTarget(progressedTargetText(evaluation, history), progressedLever(evaluation));
      };
    }

    private TargetType targetType(SessionEvaluation evaluation) {
      if (evaluation.targetUnit() == TargetUnit.SECONDS) {
        return TargetType.TIME_TARGET;
      }
      if (evaluation.progressionMode() == ProgressionMode.LOAD_FIRST || evaluation.defaultLoadKg() != null) {
        return TargetType.LOAD_TARGET;
      }
      if (evaluation.progressionMode() == ProgressionMode.DENSITY_FIRST) {
        return TargetType.DENSITY_TARGET;
      }
      if (evaluation.canChangeVariation()) {
        return TargetType.VARIATION_TARGET;
      }
      return TargetType.REP_TARGET;
    }

    private String progressedTargetText(SessionEvaluation evaluation, HistorySignal history) {
      if (evaluation.progressionMode() == ProgressionMode.MAINTENANCE || history.benchmarkCooldownActive()) {
        return formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit());
      }
      if (evaluation.progressionMode() == ProgressionMode.REPS_FIRST) {
        return formatTarget(evaluation.totalSets(), cappedValue(evaluation.targetValue() + 1), evaluation.targetUnit());
      }
      return switch (evaluation.profile()) {
        case WEIGHTED_ENDURANCE, DIPS -> formatTarget(evaluation.totalSets(), cappedValue(evaluation.targetValue() + 1), evaluation.targetUnit());
        case BODYWEIGHT_ENDURANCE, PULL_UPS -> formatTarget(evaluation.totalSets() + 1, evaluation.targetValue(), evaluation.targetUnit());
        case UNILATERAL_VOLUME, SPLIT_SQUATS -> formatTarget(evaluation.totalSets() + 4, evaluation.targetValue(), evaluation.targetUnit());
        default -> formatTarget(evaluation.totalSets() + 2, evaluation.targetValue(), evaluation.targetUnit());
      };
    }

    private int cappedValue(int value) {
      return value;
    }

    private String progressedLever(SessionEvaluation evaluation) {
      if (evaluation.progressionMode() == ProgressionMode.MAINTENANCE) {
        return "Maintain target and stabilize quality";
      }
      if (evaluation.progressionMode() == ProgressionMode.REPS_FIRST) {
        return "Add 1 rep per set before adding sets or load";
      }
      return switch (evaluation.profile()) {
        case WEIGHTED_ENDURANCE, DIPS -> "Add 1 rep per set before adding load";
        case BODYWEIGHT_ENDURANCE, PULL_UPS -> "Add 1 conservative set";
        case UNILATERAL_VOLUME, SPLIT_SQUATS -> "Add 4 sets";
        case ISOMETRIC_HOLD -> "Add hold time conservatively";
        default -> "Add 2 sets";
      };
    }

    private String weightedRepeatTarget(SessionEvaluation evaluation) {
      return formatTarget(evaluation.totalSets(), evaluation.targetValue(), evaluation.targetUnit())
          + " +" + trimLoad(evaluation.defaultLoadKg()) + "kg";
    }

    private String formatTarget(int sets, int value, TargetUnit unit) {
      return sets + "x" + value + (unit == TargetUnit.SECONDS ? " seconds" : "");
    }

    private String formatSplitTarget(int fullSets, int fullValue, int remainingSets, int fallbackValue, TargetUnit unit) {
      if (remainingSets <= 0) {
        return formatTarget(fullSets, fullValue, unit);
      }
      return formatTarget(fullSets, fullValue, unit) + " + " + formatTarget(remainingSets, fallbackValue, unit);
    }

    private String targetUnitText(TargetUnit unit, int value) {
      return unit == TargetUnit.SECONDS ? value + " second holds" : value + "s";
    }

    private String trimLoad(Double loadKg) {
      if (loadKg == null) {
        return "0";
      }
      return loadKg % 1 == 0 ? String.valueOf(loadKg.intValue()) : String.valueOf(loadKg);
    }
  }

  private static class ExplanationBuilder {
    String perExercise(
        String exerciseName,
        SessionEvaluation evaluation,
        HistorySignal history,
        NextTargetClassification classification,
        ProgressionDecision decision
    ) {
      if (evaluation.logs().isEmpty()) {
        return "No sets were logged for " + exerciseName + ", so the next target repeats the planned work without progression.";
      }
      if (evaluation.loadFallback()) {
        return exerciseName + " used load or bodyweight fallback, so the next target protects quality before adding load or volume.";
      }
      if (history.twoFailedSessions()) {
        return exerciseName + " has failed twice recently, so the next target deloads instead of treating this as one bad day.";
      }
      if (history.twoHardSessions()) {
        return exerciseName + " has been hard for two recent sessions, so the target repeats before progressing.";
      }
      if (evaluation.maxDrop() >= 2) {
        return exerciseName + " dropped by " + evaluation.maxDrop() + " from the target of " + evaluation.targetValue()
            + " near the end, so the next target rebuilds quality before progressing.";
      }
      if (evaluation.highRpe()) {
        return exerciseName + " reached very high effort, so the next target avoids progression even if some work was completed.";
      }
      if (evaluation.highJointStress()) {
        return exerciseName + " had high joint stress, so the next target stays conservative for safety.";
      }
      if (decision == ProgressionDecision.PROGRESS && evaluation.missedSets() > 0) {
        return exerciseName + " completed " + evaluation.fullSets() + " of " + evaluation.totalSets()
            + " target sets at full quality, so progression converts only part of the missed work.";
      }
      if (decision == ProgressionDecision.PROGRESS) {
        return exerciseName + " completed all planned work at manageable effort, so the next target adds a small amount of volume within the exercise profile.";
      }
      if (evaluation.lowEnergy()) {
        return exerciseName + " was completed on low energy, so the target repeats before adding stress.";
      }
      return exerciseName + " stays conservative because the engine found no clear reason to progress aggressively.";
    }

    String overall(NextTargetItem limitingItem) {
      return limitingItem.getExerciseName() + " limited the session. " + limitingItem.getExplanation();
    }
  }

  private record SessionEvaluation(
      List<PlannedSet> plannedSets,
      List<SetLog> logs,
      int totalSets,
      int loggedSets,
      int targetValue,
      TargetUnit targetUnit,
      int fullSets,
      int missedSets,
      int minCompleted,
      double completedRatio,
      double volumeRatio,
      int maxDrop,
      int totalCompleted,
      Integer rpe,
      JointStress jointStress,
      EnergyLevel energy,
      ProgressionMode progressionMode,
      SessionIntent sessionIntent,
      ProgressionProfile profile,
      Double defaultLoadKg,
      boolean loadFallback,
      boolean benchmarkCooldownActive
  ) {
    PlannedSet primarySet() {
      return plannedSets.get(0);
    }

    boolean cleanCompletion() {
      return totalSets > 0 && fullSets == totalSets && missedSets == 0;
    }

    boolean highRpe() {
      return rpe != null && rpe >= 9;
    }

    boolean moderateRpe() {
      return rpe == null || rpe <= 7;
    }

    boolean highJointStress() {
      return jointStress == JointStress.HIGH;
    }

    boolean mildJointStress() {
      return jointStress == JointStress.MILD;
    }

    boolean lowEnergy() {
      return energy == EnergyLevel.LOW;
    }

    boolean highEnergy() {
      return energy == EnergyLevel.HIGH;
    }

    boolean easySignals() {
      return cleanCompletion() && moderateRpe() && !mildJointStress() && !highJointStress();
    }

    boolean canChangeVariation() {
      return profile == ProgressionProfile.DENSITY_REPS
          && primarySet().getVariationRank() > 0
          && highEnergy()
          && !mildJointStress()
          && !highJointStress()
          && (rpe == null || rpe <= 6);
    }
  }

  private record HistorySignal(
      long recentCleanCompletions,
      long recentHardSessions,
      long recentFailedSessions,
      long recentHighJointStressSessions,
      boolean benchmarkCooldownActive
  ) {
    static HistorySignal empty() {
      return new HistorySignal(0, 0, 0, 0, false);
    }

    static HistorySignal from(
        List<NextTargetClassification> classifications,
        long cleanSessions,
        long highJointStressSessions,
        boolean benchmarkCooldownActive
    ) {
      var lastThree = classifications.stream().limit(3).toList();
      return new HistorySignal(
          cleanSessions,
          lastThree.stream().filter(classification -> classification == NextTargetClassification.HARD).count(),
          lastThree.stream().filter(classification -> classification == NextTargetClassification.FAILED || classification == NextTargetClassification.DELOAD).count(),
          highJointStressSessions,
          benchmarkCooldownActive
      );
    }

    boolean hasTrend() {
      return recentCleanCompletions > 0 || recentHardSessions > 0 || recentFailedSessions > 0 || recentHighJointStressSessions > 0 || benchmarkCooldownActive;
    }

    boolean threeCleanSessions() {
      return recentCleanCompletions >= 3;
    }

    boolean twoHardSessions() {
      return recentHardSessions >= 2;
    }

    boolean twoFailedSessions() {
      return recentFailedSessions >= 2;
    }

    boolean highJointStressTwice() {
      return recentHighJointStressSessions >= 2;
    }

    String description() {
      if (!hasTrend()) {
        return "No meaningful history trend was available. ";
      }
      return "History trend: " + recentCleanCompletions + " clean, " + recentHardSessions + " hard, "
          + recentFailedSessions + " failed, " + recentHighJointStressSessions + " high-stress recent sessions. "
          + (benchmarkCooldownActive ? "Benchmark cooldown is active. " : "");
    }
  }

  private record GeneratedTarget(String targetText, String progressionLever) {
  }

  private enum TargetType {
    REP_TARGET,
    TIME_TARGET,
    LOAD_TARGET,
    DENSITY_TARGET,
    VARIATION_TARGET,
    MIXED_TARGET
  }
}
