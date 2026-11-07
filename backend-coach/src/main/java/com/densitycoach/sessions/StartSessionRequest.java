package com.densitycoach.sessions;

import jakarta.validation.constraints.NotBlank;

public record StartSessionRequest(
    @NotBlank String templateId,
    String clientRequestId,
    java.util.UUID nextTargetId,
    java.util.Map<String, com.densitycoach.training.SetPrescription> prescriptionOverrides,
    java.time.Instant startedAt,
    String routineRevisionId,
    java.util.Map<String, java.util.List<com.densitycoach.training.SetPlan>> setPlanOverrides,
    String scheduleOccurrenceId
) {
  public StartSessionRequest(String templateId, String clientRequestId, java.util.UUID nextTargetId,
      java.util.Map<String, com.densitycoach.training.SetPrescription> prescriptionOverrides, java.time.Instant startedAt) {
    this(templateId, clientRequestId, nextTargetId, prescriptionOverrides, startedAt, null, null, null);
  }
  public StartSessionRequest(String templateId, String clientRequestId) { this(templateId, clientRequestId, null, null, null); }
}
