package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.ProgressionDecision;

public record ProgressionCandidateDto(
    String candidateId,
    String exerciseId,
    String exerciseName,
    String kind,
    NextTargetClassification classification,
    ProgressionDecision decision,
    String targetText,
    String progressionLever,
    String reason,
    com.densitycoach.training.SetPrescription prescription,
    java.util.List<com.densitycoach.training.SetPlan> setPlans
) {
  public ProgressionCandidateDto(String candidateId, String exerciseId, String exerciseName, String kind,
      NextTargetClassification classification, ProgressionDecision decision, String targetText, String progressionLever,
      String reason, com.densitycoach.training.SetPrescription prescription) {
    this(candidateId, exerciseId, exerciseName, kind, classification, decision, targetText, progressionLever, reason, prescription, java.util.List.of());
  }
  public ProgressionCandidateDto(String candidateId, String exerciseId, String exerciseName, String kind,
      NextTargetClassification classification, ProgressionDecision decision, String targetText,
      String progressionLever, String reason) {
    this(candidateId, exerciseId, exerciseName, kind, classification, decision, targetText, progressionLever, reason, null);
  }
}
