package com.densitycoach.training;

import com.densitycoach.nexttargets.*;
import com.densitycoach.sessions.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;

public final class StrengthProgression implements ProgressionStrategy {
  @Override public NextTarget generate(TrainingSession session) {
    var groups = new LinkedHashMap<String, List<PlannedSet>>();
    session.getPlannedSets().forEach(set -> groups.computeIfAbsent(set.getExerciseId(), k -> new ArrayList<>()).add(set));
    var items = new ArrayList<NextTargetItem>();
    for (var sets : groups.values()) {
      var first = sets.get(0);
      var original = sets.stream().map(PlannedSet::getPrescription).filter(java.util.Objects::nonNull)
          .filter(p -> p.setRole() == SetPrescription.SetRole.WORKING).findFirst().orElse(first.getPrescription());
      if (original == null) throw new IllegalStateException("Strength set is missing its snapshot");
      var working = sets.stream().filter(s -> s.getPrescription().setRole() == SetPrescription.SetRole.WORKING).toList();
      if (working.isEmpty()) continue;
      var logs = session.getSetLogs().stream().filter(log -> working.contains(log.getPlannedSet())).toList();
      var complete = !working.isEmpty() && logs.size() == working.size()
          && logs.stream().allMatch(log -> log.getStatus() == SetLogStatus.COMPLETED && !log.isUsedBodyweightFallback()
              && log.getCompletedValue() >= log.getPlannedSet().getPrescription().repMax()
              && (log.getPlannedSet().getPrescription().loadType() == SetPrescription.LoadType.BODYWEIGHT
                  || log.getLoadKg() != null && Math.abs(log.getLoadKg() - log.getPlannedSet().getPrescription().loadKg()) < 0.001));
      var mixed = working.stream().map(s -> s.getPrescription().loadKg()).distinct().count() > 1
          || working.stream().map(s -> s.getPrescription().strategy()).distinct().count() > 1;
      var stressed = session.getJointStress() == JointStress.HIGH || session.getRpe() != null && session.getRpe() >= 9
          || session.getEnergy() == EnergyLevel.LOW || logs.stream().anyMatch(log -> log.getRir() != null && log.getRir() == 0);
      var next = original;
      String reason = "Repeat this prescription until all working sets reach the top of the range with manageable effort.";
      var decision = ProgressionDecision.REPEAT;
      var observedAllWorkingSets = logs.size() == working.size() && logs.stream().noneMatch(log -> log.getStatus() == SetLogStatus.SKIPPED || log.isUsedBodyweightFallback()
          || log.getPlannedSet().getPrescription().loadType() != SetPrescription.LoadType.BODYWEIGHT && (log.getLoadKg() == null || Math.abs(log.getLoadKg() - log.getPlannedSet().getPrescription().loadKg()) >= .001));
      var missedMinimum = logs.stream().filter(log -> log.getStatus() == SetLogStatus.FAILED || log.getCompletedValue() < log.getPlannedSet().getPrescription().repMin()).count();
      if (!mixed && observedAllWorkingSets && missedMinimum * 2 >= working.size() && original.loadType() == SetPrescription.LoadType.EXTERNAL
          && original.targetKind() != SetPrescription.TargetKind.DURATION && original.loadKg() >= original.loadIncrementKg()
          && original.strategy() != SetPrescription.Strategy.MAINTENANCE) {
        next = original.withTarget(original.repMin(), original.repMax(), Math.round((original.loadKg() - original.loadIncrementKg()) * 1000) / 1000.0);
        decision = ProgressionDecision.REDUCE_LOAD;
        reason = "At least half of the observed working sets missed the minimum. Reduce one available load increment and rebuild within the same range.";
      }
      if (complete && !mixed && !stressed && original.strategy() != SetPrescription.Strategy.MAINTENANCE) {
        if ((original.strategy() == SetPrescription.Strategy.DOUBLE_PROGRESSION || original.strategy() == SetPrescription.Strategy.FIXED_REPS_LOAD)
            && original.loadType() == SetPrescription.LoadType.EXTERNAL && original.loadKg() + original.loadIncrementKg() <= 2000) {
          next = original.withTarget(original.repMin(), original.repMax(), Math.round((original.loadKg() + original.loadIncrementKg()) * 1000) / 1000.0);
          reason = "Every working set reached the top of its range. Add one available load increment and restart at the lower rep target.";
        } else if ((original.strategy() == SetPrescription.Strategy.HOLD_TIME || original.targetKind() == SetPrescription.TargetKind.DURATION) && original.repMax() <= 9995) {
          next = original.withTarget(original.repMin() + 5, original.repMax() + 5, original.loadKg());
          reason = "All holds reached their duration. Add five seconds while preserving the exercise variation.";
        } else if (original.strategy() == SetPrescription.Strategy.REP_PROGRESSION && original.loadType() != SetPrescription.LoadType.ASSISTANCE && original.repMax() < 10000) {
          next = original.withTarget(original.repMin() + 1, original.repMax() + 1, original.loadKg());
          reason = "All working sets met their targets. Add one repetition per working set.";
        }
        if (!next.equals(original)) decision = ProgressionDecision.PROGRESS;
      }
      if (stressed && decision == ProgressionDecision.REPEAT) reason = "Effort or joint-stress signals favor repeating the prescription. No automatic increase was applied.";
      if (mixed) reason = "Mixed working loads or strategies require review. The individual saved set targets were kept unchanged.";
      var plans = new java.util.ArrayList<SetPlan>();
      for (var set : working) {
        var p = set.getPrescription();
        var actual = logs.stream().filter(l -> l.getPlannedSet() == set).findFirst().orElse(null);
        if (!mixed && decision != ProgressionDecision.REPEAT) p = p.withTarget(next.repMin(), next.repMax(), next.loadKg());
        else if (!mixed && !stressed && observedAllWorkingSets && missedMinimum == 0 && original.strategy() == SetPrescription.Strategy.DOUBLE_PROGRESSION
            && actual != null && actual.getStatus() == SetLogStatus.COMPLETED) p = p.withTarget(Math.min(p.repMax(), actual.getCompletedValue() + 1), p.repMax(), p.loadKg());
        plans.add(new SetPlan(set.getSetKey() == null ? set.getExerciseId() + ":" + set.getSetNumber() : set.getSetKey(), p, set.getTargetRir()));
      }
      var label = working.size() + " x " + next.repMin() + (next.repMax() == next.repMin() ? "" : "–" + next.repMax())
          + (next.targetKind() == SetPrescription.TargetKind.DURATION ? " seconds" : " reps")
          + (next.loadType() == SetPrescription.LoadType.BODYWEIGHT ? " · bodyweight" : " @ " + next.loadKg() + " kg");
      var item = new NextTargetItem(first.getExerciseId(), first.getExerciseName(), stressed || decision == ProgressionDecision.REDUCE_LOAD ? NextTargetClassification.HARD : NextTargetClassification.NORMAL,
          decision, label, decision == ProgressionDecision.PROGRESS ? "Progress working sets" : decision == ProgressionDecision.REDUCE_LOAD ? "Reduce working load" : "Repeat working sets", reason, null, 0.8, items.size() + 1);
      item.setPrescription(next);
      item.setTargetSets(working.size());
      item.setSetPlans(plans);
      items.add(item);
    }
    var target = new NextTarget(session.getTemplateId(), session.getTemplateName(), "SESSION", "Strength session",
        items.stream().anyMatch(i -> i.getClassification() == NextTargetClassification.HARD) ? NextTargetClassification.HARD : NextTargetClassification.NORMAL,
        items.stream().anyMatch(i -> i.getDecision() == ProgressionDecision.REDUCE_LOAD) ? ProgressionDecision.REDUCE_LOAD : items.stream().anyMatch(i -> i.getDecision() == ProgressionDecision.PROGRESS) ? ProgressionDecision.PROGRESS : ProgressionDecision.REPEAT,
        items.stream().map(i -> i.getExerciseName() + ": " + i.getTargetText()).collect(java.util.stream.Collectors.joining(" / ")),
        "Strength progression", "Targets use completed working sets and the saved exercise prescription. Warm-ups do not drive progression.",
        null, 0.8, session.getId(), session.getUserId());
    items.forEach(target::addExerciseTarget);
    return target;
  }
}
