package com.densitycoach.training;

import com.densitycoach.common.errors.ValidationException;

public record SetPlan(String setKey, SetPrescription prescription, Integer targetRir) {
  public SetPlan {
    if (setKey == null || setKey.isBlank() || setKey.length() > 120 || prescription == null
        || targetRir != null && (targetRir < 0 || targetRir > 10)) throw new ValidationException("Invalid planned set");
  }
}
