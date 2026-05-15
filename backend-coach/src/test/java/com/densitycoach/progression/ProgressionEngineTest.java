package com.densitycoach.progression;

import static org.assertj.core.api.Assertions.assertThat;

import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.nexttargets.BenchmarkEventRepository;
import com.densitycoach.progression.ProgressionProfile;
import com.densitycoach.sessions.JointStress;
import com.densitycoach.sessions.PlannedSet;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.SetLog;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.IntervalType;
import com.densitycoach.templates.TargetUnit;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

class ProgressionEngineTest {
  private final ProgressionEngine engine = new ProgressionEngine();

  @Test
  void classifiesCompleteModerateRpeAsNormal() {
    var session = sessionWithTarget(20, 7, values(20, 7), 7);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.NORMAL);
    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.PROGRESS);
    assertThat(nextTarget.getTargetText()).isEqualTo("22x7");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Add 2 sets");
    assertThat(nextTarget.getExplanation()).contains("adds a small amount of volume");
    assertThat(nextTarget.getConfidence()).isBetween(0.85, 1.0);
  }

  @Test
  void convertsLateRepDropGraduallyAsHard() {
    var session = sessionWithTarget(20, 7, concat(values(16, 7), values(4, 6)), 8);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.HARD);
    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.PROGRESS);
    assertThat(nextTarget.getTargetText()).isEqualTo("18x7 + 2x6");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Convert 2 sets into 7s");
    assertThat(nextTarget.getExplanation()).contains("16 of 20 target sets");
    assertThat(nextTarget.getConfidence()).isBetween(0.85, 1.0);
  }

  @Test
  void repeatsTargetWhenEffortIsVeryHigh() {
    var session = sessionWithTarget(20, 7, concat(values(15, 7), values(5, 6)), 9);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.FAILED);
    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.REPEAT);
    assertThat(nextTarget.getTargetText()).isEqualTo("20x7");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Repeat the target");
  }

  @Test
  void classifiesVeryHighRpeAsFailedWithoutAutomaticDeload() {
    var session = sessionWithTarget(20, 7, values(20, 7), 9);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.FAILED);
    assertThat(nextTarget.getTargetText()).isEqualTo("20x7");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Repeat the target");
  }

  @Test
  void reducesTargetForLargeDropOffWithoutDeloadInFirstPass() {
    var session = sessionWithTarget(20, 7, concat(values(8, 7), values(8, 6), values(4, 5)), 9);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.FAILED);
    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.DELOAD);
    assertThat(nextTarget.getTargetText()).isEqualTo("20x6");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Reduce reps by 1");
  }

  @Test
  void progressesDipsByRepsBeforeSetsOrLoad() {
    var session = sessionWithTarget(20, 7, values(20, 7), 7, ProgressionProfile.DIPS);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.NORMAL);
    assertThat(nextTarget.getTargetText()).isEqualTo("20x8");
    assertThat(nextTarget.getProgressionLever()).contains("Add 1 rep");
  }

  @Test
  void keepsPullUpProgressionConservativeWhenClean() {
    var session = sessionWithTarget(20, 5, values(20, 5), 7, ProgressionProfile.PULL_UPS);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getTargetText()).isEqualTo("21x5");
    assertThat(nextTarget.getProgressionLever()).contains("conservative");
  }

  @Test
  void progressesSplitSquatsMoreFreelyWhenClean() {
    var session = sessionWithTarget(30, 5, values(30, 5), 7, ProgressionProfile.SPLIT_SQUATS);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getTargetText()).isEqualTo("34x5");
    assertThat(nextTarget.getProgressionLever()).isEqualTo("Add 4 sets");
  }

  @Test
  void highJointStressPreventsProgression() {
    var session = sessionWithTarget(20, 7, values(20, 7), 7, ProgressionProfile.DIPS);
    session.complete(7, JointStress.HIGH, null, null);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getClassification()).isEqualTo(NextTargetClassification.FAILED);
    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.REPEAT);
    assertThat(nextTarget.getTargetText()).isEqualTo("20x7");
    assertThat(nextTarget.getSafetyNote()).contains("joint stress");
  }

  @Test
  void createsPerExerciseTargetsForMultiExerciseTemplates() {
    var session = new TrainingSession("push-b", "Push B", IntervalType.DENSITY);
    addExercise(session, "weighted-dips", "Weighted Dips", 8, 5, ProgressionProfile.DIPS, values(8, 5));
    addExercise(session, "planche-lean", "Pseudo Planche Lean", 4, 20, ProgressionProfile.GENERAL, values(4, 20));
    session.complete(7, null, null);

    var nextTarget = engine.generateNextTarget(session);

    assertThat(nextTarget.getExerciseTargets()).hasSize(2);
    assertThat(nextTarget.getTargetText()).contains("Weighted Dips:");
    assertThat(nextTarget.getTargetText()).contains("Pseudo Planche Lean:");
  }

  @Test
  void repeatsCleanCurrentTargetAfterTwoRecentHardSessions() {
    var userId = UUID.randomUUID();
    var current = persistedSessionWithTarget(userId, 20, 7, values(20, 7), 7);
    var hardOne = persistedSessionWithTarget(userId, 20, 7, concat(values(16, 7), values(4, 6)), 8);
    var hardTwo = persistedSessionWithTarget(userId, 20, 7, concat(values(15, 7), values(5, 6)), 8);
    var repository = Mockito.mock(TrainingSessionRepository.class);
    var benchmarkRepository = Mockito.mock(BenchmarkEventRepository.class);
    Mockito.when(repository.findRecentByUserIdAndStatusAndExerciseId(
            Mockito.eq(userId),
            Mockito.eq(SessionStatus.COMPLETED),
            Mockito.eq("weighted-dips"),
            Mockito.eq(current.getId()),
            Mockito.any(Pageable.class)
        ))
        .thenReturn(new PageImpl<>(List.of(hardOne, hardTwo)));
    var historyAwareEngine = new ProgressionEngine(repository, benchmarkRepository);

    var nextTarget = historyAwareEngine.generateNextTarget(current);

    assertThat(nextTarget.getDecision()).isEqualTo(ProgressionDecision.REPEAT);
    assertThat(nextTarget.getWhyThisTarget()).contains("Limiting exercise");
    assertThat(nextTarget.getWhyThisTarget()).contains("History trend");
  }

  private TrainingSession sessionWithTarget(int sets, int targetValue, List<Integer> completedValues, int rpe) {
    return sessionWithTarget(sets, targetValue, completedValues, rpe, ProgressionProfile.GENERAL);
  }

  private TrainingSession sessionWithTarget(
      int sets,
      int targetValue,
      List<Integer> completedValues,
      int rpe,
      ProgressionProfile progressionProfile
  ) {
    var session = new TrainingSession("push-b", "Push B", IntervalType.DENSITY);

    for (var index = 1; index <= sets; index++) {
      session.addPlannedSet(new PlannedSet(
          "weighted-dips",
          "Weighted Dips",
          index,
          index,
          targetValue,
          TargetUnit.REPS,
          progressionProfile
      ));
    }

    for (var index = 0; index < completedValues.size(); index++) {
      var plannedSet = session.getPlannedSets().get(index);
      var completedValue = completedValues.get(index);
      var status = completedValue >= targetValue ? SetLogStatus.COMPLETED : SetLogStatus.FAILED;
      session.addSetLog(new SetLog(plannedSet, completedValue, status));
    }

    session.complete(rpe, null, null);
    return session;
  }

  private TrainingSession persistedSessionWithTarget(UUID userId, int sets, int targetValue, List<Integer> completedValues, int rpe) {
    var session = new TrainingSession("push-b", "Push B", IntervalType.DENSITY, null, userId, ProgressionMode.VOLUME_FIRST);
    ReflectionTestUtils.setField(session, "id", UUID.randomUUID());

    for (var index = 1; index <= sets; index++) {
      session.addPlannedSet(new PlannedSet(
          "weighted-dips",
          "Weighted Dips",
          index,
          index,
          targetValue,
          TargetUnit.REPS,
          ProgressionProfile.GENERAL
      ));
    }

    for (var index = 0; index < completedValues.size(); index++) {
      var plannedSet = session.getPlannedSets().get(index);
      var completedValue = completedValues.get(index);
      var status = completedValue >= targetValue ? SetLogStatus.COMPLETED : SetLogStatus.FAILED;
      session.addSetLog(new SetLog(plannedSet, completedValue, status));
    }

    session.complete(rpe, null, null);
    return session;
  }

  private List<Integer> values(int count, int value) {
    return java.util.stream.IntStream.range(0, count).mapToObj(ignored -> value).toList();
  }

  private List<Integer> concat(List<Integer> first, List<Integer> second) {
    return java.util.stream.Stream.concat(first.stream(), second.stream()).toList();
  }

  private List<Integer> concat(List<Integer> first, List<Integer> second, List<Integer> third) {
    return java.util.stream.Stream.concat(java.util.stream.Stream.concat(first.stream(), second.stream()), third.stream())
        .toList();
  }

  private void addExercise(
      TrainingSession session,
      String exerciseId,
      String exerciseName,
      int sets,
      int targetValue,
      ProgressionProfile profile,
      List<Integer> completedValues
  ) {
    var offset = session.getPlannedSets().size();
    for (var index = 1; index <= sets; index++) {
      session.addPlannedSet(new PlannedSet(
          exerciseId,
          exerciseName,
          offset + index,
          index,
          targetValue,
          TargetUnit.REPS,
          profile
      ));
    }
    for (var index = 0; index < completedValues.size(); index++) {
      var plannedSet = session.getPlannedSets().get(offset + index);
      var completedValue = completedValues.get(index);
      var status = completedValue >= targetValue ? SetLogStatus.COMPLETED : SetLogStatus.FAILED;
      session.addSetLog(new SetLog(plannedSet, completedValue, status));
    }
  }
}
