package com.densitycoach.training;

import com.densitycoach.common.errors.ValidationException;

public record SetPrescription(
    String exerciseIdentity, String equipment, String grip, LoadType loadType,
    SetRole setRole, TargetKind targetKind, int repMin, int repMax,
    double loadKg, double loadIncrementKg, int restSeconds, Strategy strategy
) {
  public enum LoadType { EXTERNAL, BODYWEIGHT, ASSISTANCE }
  public enum SetRole { WARMUP, WORKING, BACKOFF }
  public enum TargetKind { FIXED_REPS, REP_RANGE, AMRAP, DURATION }
  public enum Strategy { DOUBLE_PROGRESSION, FIXED_REPS_LOAD, REP_PROGRESSION, HOLD_TIME, MAINTENANCE }

  public SetPrescription {
    if (exerciseIdentity == null || exerciseIdentity.isBlank() || exerciseIdentity.length() > 180 || exerciseIdentity.contains("|")
        || equipment != null && (equipment.length() > 180 || equipment.contains("|"))
        || grip != null && (grip.length() > 180 || grip.contains("|"))
        || loadType == null || setRole == null || targetKind == null || strategy == null
        || repMin < 1 || repMax < repMin || repMax > 10000
        || !Double.isFinite(loadKg) || loadKg < 0 || loadKg > 2000
        || !Double.isFinite(loadIncrementKg) || loadIncrementKg <= 0 || loadIncrementKg > 100
        || restSeconds < 0 || restSeconds > 1800) {
      throw new ValidationException("Invalid set prescription");
    }
    equipment = equipment == null ? "" : equipment.trim();
    grip = grip == null ? "" : grip.trim();
  }

  public String comparisonKey() {
    return exerciseIdentity + "|" + equipment + "|" + grip + "|" + loadType + "|" + targetKind;
  }

  public SetPrescription withTarget(int min, int max, double load) {
    return new SetPrescription(exerciseIdentity, equipment, grip, loadType, setRole, targetKind,
        min, max, load, loadIncrementKg, restSeconds, strategy);
  }

  public SetPrescription withRole(SetRole role) {
    return new SetPrescription(exerciseIdentity, equipment, grip, loadType, role, targetKind,
        repMin, repMax, loadKg, loadIncrementKg, restSeconds, strategy);
  }
}
