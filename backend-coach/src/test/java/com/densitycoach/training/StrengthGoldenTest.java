package com.densitycoach.training;

import static org.assertj.core.api.Assertions.*;
import com.densitycoach.sessions.*;
import com.densitycoach.templates.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class StrengthGoldenTest {
  @Test void sharedOfflineFixturesMatchCanonicalRules() throws Exception {
    try (var input = getClass().getResourceAsStream("/golden/strength-progression.json")) {
      for (var fixture : new ObjectMapper().readTree(input)) {
        var session = new TrainingSession("routine", "Strength", IntervalType.DENSITY);
        session.setWorkoutMode(WorkoutMode.STRENGTH);
        var p = new SetPrescription("bench", "barbell", "", SetPrescription.LoadType.EXTERNAL, SetPrescription.SetRole.WORKING,
            SetPrescription.TargetKind.REP_RANGE, 6, 8, 20, 2.5, 0, SetPrescription.Strategy.DOUBLE_PROGRESSION);
        for (int i = 0; i < fixture.path("reps").size(); i++) {
          var set = new PlannedSet("bench", "Bench", i + 1, i + 1, 6, TargetUnit.REPS);
          set.setPrescription(p); session.addPlannedSet(set);
          if (!fixture.path("reps").get(i).isNull()) {
            var log = new SetLog(set, fixture.path("reps").get(i).asInt(), SetLogStatus.COMPLETED, 20.0, "Bench", false);
            log.setRir(fixture.path("rir").asInt()); session.addSetLog(log);
          }
        }
        if (fixture.has("energy")) session.complete(null, null, EnergyLevel.valueOf(fixture.path("energy").asText()), null, null);
        var target = new StrengthProgression().generate(session).getExerciseTargets().get(0);
        assertThat(target.getDecision().name()).as(fixture.path("name").asText()).isEqualTo(fixture.path("decision").asText());
        assertThat(target.getPrescription().loadKg()).isEqualTo(fixture.path("load").asDouble());
        for (int i = 0; i < target.getSetPlans().size(); i++) assertThat(target.getSetPlans().get(i).prescription().repMin()).isEqualTo(fixture.path("minimums").get(i).asInt());
      }
    }
  }
}
