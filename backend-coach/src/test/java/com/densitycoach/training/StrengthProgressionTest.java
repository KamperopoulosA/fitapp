package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import com.densitycoach.sessions.*;
import com.densitycoach.templates.*;
import com.densitycoach.nexttargets.ProgressionDecision;
import org.junit.jupiter.api.Test;

class StrengthProgressionTest {
  private SetPrescription prescription(SetPrescription.SetRole role) {
    return new SetPrescription("bench", "barbell", "pronated", SetPrescription.LoadType.EXTERNAL, role,
        SetPrescription.TargetKind.REP_RANGE, 6, 8, 20, 2.5, 90, SetPrescription.Strategy.DOUBLE_PROGRESSION);
  }
  private TrainingSession session(int reps, boolean warmup, Integer rir) {
    var session = new TrainingSession("routine", "Strength", IntervalType.DENSITY);
    session.setWorkoutMode(WorkoutMode.STRENGTH);
    for (int i = 1; i <= 3; i++) {
      var set = new PlannedSet("block", "Bench", i, i, 6, TargetUnit.REPS);
      set.setPrescription(prescription(warmup && i == 1 ? SetPrescription.SetRole.WARMUP : SetPrescription.SetRole.WORKING)); session.addPlannedSet(set);
      var log = new SetLog(set, warmup && i == 1 ? 1 : reps, SetLogStatus.COMPLETED, 20.0, "Bench", false);
      log.setRir(rir); session.addSetLog(log);
    }
    return session;
  }
  @Test void increasesOneIncrementOnlyAfterEveryWorkingSetReachesTop() {
    var target = new StrengthProgression().generate(session(8, false, 2));
    assertThat(target.getDecision()).isEqualTo(ProgressionDecision.PROGRESS);
    assertThat(target.getExerciseTargets().get(0).getPrescription().loadKg()).isEqualTo(22.5);
    assertThat(target.getExerciseTargets().get(0).getPrescription().repMin()).isEqualTo(6);
    assertThat(target.getExerciseTargets().get(0).getTargetSets()).isEqualTo(3);
  }
  @Test void ignoresWarmupPerformance() {
    var target = new StrengthProgression().generate(session(8, true, 2));
    assertThat(target.getExerciseTargets().get(0).getPrescription().loadKg()).isEqualTo(22.5);
    assertThat(target.getExerciseTargets().get(0).getTargetSets()).isEqualTo(2);
  }
  @Test void repeatsForMissingWorkingSetAndReducesOnlyObservedPoorPerformance() {
    var session = session(8, false, 2); session.getSetLogs().remove(0);
    assertThat(new StrengthProgression().generate(session).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
    var reduced = new StrengthProgression().generate(session(5, false, 2));
    assertThat(reduced.getDecision()).isEqualTo(ProgressionDecision.REDUCE_LOAD);
    assertThat(reduced.getExerciseTargets().get(0).getPrescription().loadKg()).isEqualTo(17.5);
    assertThat(new StrengthProgression().generate(session(7, false, 2)).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
  }
  @Test void rirZeroDoesNotTurnACompletedSetIntoFailedButBlocksIncrease() {
    var session = session(8, false, 0);
    assertThat(session.getSetLogs()).allMatch(log -> log.getStatus() == SetLogStatus.COMPLETED);
    assertThat(new StrengthProgression().generate(session).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
  }
  @Test void jointStressAndHighRpeBlockIncrease() {
    var session = session(8, false, null); session.complete(9, JointStress.HIGH, EnergyLevel.NORMAL, null, null);
    assertThat(new StrengthProgression().generate(session).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
  }
  @Test void identitiesAndUnitsCannotAccidentallyMergeVariations() {
    var p = prescription(SetPrescription.SetRole.WORKING);
    var other = new SetPrescription("bench", "smith", "pronated", p.loadType(), p.setRole(), p.targetKind(), 6, 8, 20, 2.5, 90, p.strategy());
    assertThat(other.comparisonKey()).isNotEqualTo(p.comparisonKey());
    assertThatThrownBy(() -> p.withTarget(8, 6, 20)).isInstanceOf(RuntimeException.class);
    assertThatThrownBy(() -> p.withTarget(6, 8, Double.NaN)).isInstanceOf(RuntimeException.class);
  }

  @Test void invalidPrescriptionBoundariesAreRejectedAndValidEndpointsAccepted() {
    assertThatCode(() -> new SetPrescription("id", "", "", SetPrescription.LoadType.EXTERNAL, SetPrescription.SetRole.WORKING,
        SetPrescription.TargetKind.REP_RANGE, 1, 10000, 2000, 100, 1800, SetPrescription.Strategy.MAINTENANCE)).doesNotThrowAnyException();
    for (double invalid : new double[] {-1, 2000.001, Double.NaN, Double.POSITIVE_INFINITY}) {
      assertThatThrownBy(() -> prescription(SetPrescription.SetRole.WORKING).withTarget(6, 8, invalid)).isInstanceOf(RuntimeException.class);
    }
    assertThatThrownBy(() -> prescription(SetPrescription.SetRole.WORKING).withTarget(0, 8, 20)).isInstanceOf(RuntimeException.class);
    assertThatThrownBy(() -> prescription(SetPrescription.SetRole.WORKING).withTarget(6, 10001, 20)).isInstanceOf(RuntimeException.class);
  }

  @Test void repeatAtAbsoluteLoadLimitRatherThanFailingCompletion() {
    var s = session(8, false, 2);
    for (var set : s.getPlannedSets()) set.setPrescription(prescription(SetPrescription.SetRole.WORKING).withTarget(6, 8, 2000));
    s.getSetLogs().clear();
    for (var set : s.getPlannedSets()) s.addSetLog(new SetLog(set, 8, SetLogStatus.COMPLETED, 2000.0, "Bench", false));
    assertThat(new StrengthProgression().generate(s).getExerciseTargets().get(0).getPrescription().loadKg()).isEqualTo(2000);
  }

  @Test void holdRepMaintenanceAndAssistanceUseDifferentRules() {
    for (var strategy : SetPrescription.Strategy.values()) {
      var s = session(8, false, null);
      var p = new SetPrescription("bench", "barbell", "pronated", SetPrescription.LoadType.EXTERNAL, SetPrescription.SetRole.WORKING,
          strategy == SetPrescription.Strategy.HOLD_TIME ? SetPrescription.TargetKind.DURATION : SetPrescription.TargetKind.REP_RANGE,
          6, 8, 20, 2.5, 90, strategy);
      s.getPlannedSets().forEach(set -> set.setPrescription(p));
      var result = new StrengthProgression().generate(s).getExerciseTargets().get(0).getPrescription();
      switch (strategy) {
        case DOUBLE_PROGRESSION, FIXED_REPS_LOAD -> assertThat(result.loadKg()).isEqualTo(22.5);
        case HOLD_TIME -> assertThat(result.repMax()).isEqualTo(13);
        case REP_PROGRESSION -> assertThat(result.repMax()).isEqualTo(9);
        case MAINTENANCE -> assertThat(result).isEqualTo(p);
      }
    }
    var s = session(8, false, null);
    s.getPlannedSets().forEach(set -> set.setPrescription(new SetPrescription("assisted", "machine", "neutral",
        SetPrescription.LoadType.ASSISTANCE, SetPrescription.SetRole.WORKING, SetPrescription.TargetKind.REP_RANGE,
        6, 8, 20, 2.5, 90, SetPrescription.Strategy.DOUBLE_PROGRESSION)));
    assertThat(new StrengthProgression().generate(s).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
  }
}
