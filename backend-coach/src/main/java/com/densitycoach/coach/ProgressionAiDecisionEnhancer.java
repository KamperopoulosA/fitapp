package com.densitycoach.coach;

import com.densitycoach.exercises.ExerciseCatalogItem;
import com.densitycoach.exercises.ExerciseCatalogRepository;
import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetDecisionSource;
import com.densitycoach.nexttargets.NextTargetItem;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.sessions.PlannedSet;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.TargetUnit;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

@Service
public class ProgressionAiDecisionEnhancer {
  private static final double MIN_CONFIDENCE = 0.65;

  private final ProgressionAiService aiService;
  private final TrainingProfileService profileService;
  private final TrainingSessionRepository sessionRepository;
  private final ExerciseCatalogRepository exerciseCatalogRepository;
  private final boolean aiEnabled;
  private final long timeoutMs;

  public ProgressionAiDecisionEnhancer(
      ProgressionAiService aiService,
      TrainingProfileService profileService,
      TrainingSessionRepository sessionRepository,
      ExerciseCatalogRepository exerciseCatalogRepository,
      @Value("${density.ai.enabled:false}") boolean aiEnabled,
      @Value("${density.ai.decision-timeout-ms:2500}") long timeoutMs
  ) {
    this.aiService = aiService;
    this.profileService = profileService;
    this.sessionRepository = sessionRepository;
    this.exerciseCatalogRepository = exerciseCatalogRepository;
    this.aiEnabled = aiEnabled;
    this.timeoutMs = timeoutMs;
  }

  public EnhancedProgressionTarget enhance(TrainingSession session, NextTarget baseline) {
    baseline.setDecisionSource(NextTargetDecisionSource.DETERMINISTIC);
    var candidates = candidatesFor(session, baseline);
    var context = contextFor(session, candidates);
    var contextHash = hash(context);
    if (!aiEnabled) {
      return new EnhancedProgressionTarget(
          baseline,
          AiProgressionDecisionResult.deterministic("disabled", "deterministic-fallback", "AI decision enhancement is disabled."),
          contextHash,
          0
      );
    }

    var started = System.nanoTime();
    AiProgressionDecisionResult decision;
    try {
      decision = CompletableFuture.supplyAsync(() -> aiService.recommend(context)).get(timeoutMs, TimeUnit.MILLISECONDS);
    } catch (TimeoutException exception) {
      decision = AiProgressionDecisionResult.timeout("unknown", "unknown", "AI decision exceeded " + timeoutMs + "ms.");
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      decision = AiProgressionDecisionResult.error("unknown", "unknown", "AI decision was interrupted.");
    } catch (ExecutionException exception) {
      decision = AiProgressionDecisionResult.error("unknown", "unknown", exception.getCause() == null ? exception.getMessage() : exception.getCause().getMessage());
    }
    var latencyMs = Math.round((System.nanoTime() - started) / 1_000_000.0);

    var resolved = resolve(session, baseline, candidates, decision);
    return new EnhancedProgressionTarget(resolved.target(), resolved.decision(), contextHash, latencyMs);
  }

  private ResolvedDecision resolve(
      TrainingSession session,
      NextTarget baseline,
      List<ProgressionCandidateDto> candidates,
      AiProgressionDecisionResult decision
  ) {
    if (decision == null) {
      baseline.setDecisionSource(NextTargetDecisionSource.AI_ERROR);
      return new ResolvedDecision(baseline, AiProgressionDecisionResult.error("unknown", "unknown", "AI returned no decision."));
    }
    if (decision.source() == NextTargetDecisionSource.AI_TIMEOUT || decision.source() == NextTargetDecisionSource.AI_ERROR) {
      baseline.setDecisionSource(decision.source());
      return new ResolvedDecision(baseline, decision);
    }
    if (decision.confidence() < MIN_CONFIDENCE || containsMedicalAdvice(decision)) {
      baseline.setDecisionSource(NextTargetDecisionSource.AI_REJECTED);
      return new ResolvedDecision(baseline, AiProgressionDecisionResult.rejected(decision.provider(), decision.model(), "AI decision failed confidence or safety guardrails."));
    }

    var candidatesById = candidates.stream().collect(java.util.stream.Collectors.toMap(ProgressionCandidateDto::candidateId, candidate -> candidate));
    var selections = decision.selections() == null ? List.<AiProgressionCandidateSelection>of() : decision.selections();
    var selectedByExercise = new LinkedHashMap<String, ProgressionCandidateDto>();
    for (var selection : selections) {
      if (selection == null || selection.candidateId() == null || selection.exerciseId() == null) {
        continue;
      }
      var candidate = candidatesById.get(selection.candidateId());
      if (candidate == null || !candidate.exerciseId().equals(selection.exerciseId())) {
        baseline.setDecisionSource(NextTargetDecisionSource.AI_REJECTED);
        return new ResolvedDecision(baseline, AiProgressionDecisionResult.rejected(decision.provider(), decision.model(), "AI selected an unknown or mismatched candidate."));
      }
      selectedByExercise.put(selection.exerciseId(), candidate);
    }
    if (selectedByExercise.isEmpty()) {
      baseline.setDecisionSource(NextTargetDecisionSource.AI_REJECTED);
      return new ResolvedDecision(baseline, AiProgressionDecisionResult.rejected(decision.provider(), decision.model(), "AI did not select any bounded candidate."));
    }

    var target = targetFromCandidates(session, baseline, selectedByExercise, decision);
    target.setDecisionSource(NextTargetDecisionSource.AI_ENHANCED);
    return new ResolvedDecision(target, new AiProgressionDecisionResult(
        NextTargetDecisionSource.AI_ENHANCED,
        decision.provider(),
        decision.model(),
        selections,
        decision.summary(),
        decision.rationale(),
        decision.coachingCues(),
        decision.riskFlags(),
        decision.confidence(),
        decision.error()
    ));
  }

  private NextTarget targetFromCandidates(
      TrainingSession session,
      NextTarget baseline,
      Map<String, ProgressionCandidateDto> selectedByExercise,
      AiProgressionDecisionResult decision
  ) {
    var items = new ArrayList<NextTargetItem>();
    for (var baselineItem : baseline.getExerciseTargets()) {
      var candidate = selectedByExercise.getOrDefault(baselineItem.getExerciseId(), baselineCandidate(baselineItem));
      var item = new NextTargetItem(
          candidate.exerciseId(),
          candidate.exerciseName(),
          candidate.classification(),
          candidate.decision(),
          candidate.targetText(),
          candidate.progressionLever(),
          candidate.reason(),
          baselineItem.getSafetyNote(),
          Math.min(baselineItem.getConfidence(), decision.confidence()),
          baselineItem.getDisplayOrder()
      );
      item.setTrustDetails(
          candidate.reason(),
          "AI selected bounded candidate " + candidate.kind() + ". " + candidate.reason(),
          baselineItem.getBenchmarkCooldownDays()
      );
      items.add(item);
    }

    var limiting = items.stream()
        .max(Comparator.comparingInt(item -> classificationRisk(item.getClassification())))
        .orElseThrow();
    var targetText = items.size() == 1
        ? items.get(0).getTargetText()
        : items.stream()
            .map(item -> item.getExerciseName() + ": " + item.getTargetText())
            .reduce((left, right) -> left + " / " + right)
            .orElse(limiting.getTargetText());
    var confidence = items.stream().mapToDouble(NextTargetItem::getConfidence).min().orElse(baseline.getConfidence());
    var target = new NextTarget(
        baseline.getTemplateId(),
        baseline.getTemplateName(),
        "SESSION",
        "Overall session",
        limiting.getClassification(),
        limiting.getDecision(),
        targetText,
        limiting.getProgressionLever(),
        valueOrDefault(decision.summary(), baseline.getExplanation()),
        limiting.getSafetyNote(),
        confidence,
        session.getId(),
        session.getUserId()
    );
    target.setTrustDetails(
        valueOrDefault(decision.rationale(), baseline.getReason()),
        "AI-enhanced candidate selection. Limiting exercise: " + limiting.getExerciseName() + ". " + limiting.getWhyThisTarget(),
        limiting.getBenchmarkCooldownDays()
    );
    items.forEach(target::addExerciseTarget);
    return target;
  }

  private List<ProgressionCandidateDto> candidatesFor(TrainingSession session, NextTarget baseline) {
    var candidates = new ArrayList<ProgressionCandidateDto>();
    for (var item : baseline.getExerciseTargets()) {
      candidates.add(baselineCandidate(item));
      candidates.add(conservativeCandidate(session, item));
      if (progressiveAllowed(session, item)) {
        candidates.add(progressiveCandidate(item));
      }
    }
    return candidates;
  }

  private ProgressionCandidateDto baselineCandidate(NextTargetItem item) {
    return new ProgressionCandidateDto(
        item.getExerciseId() + ":baseline",
        item.getExerciseId(),
        item.getExerciseName(),
        "baseline",
        item.getClassification(),
        item.getDecision(),
        item.getTargetText(),
        item.getProgressionLever(),
        item.getWhyThisTarget()
    );
  }

  private ProgressionCandidateDto conservativeCandidate(TrainingSession session, NextTargetItem item) {
    return new ProgressionCandidateDto(
        item.getExerciseId() + ":conservative",
        item.getExerciseId(),
        item.getExerciseName(),
        "conservative",
        item.getClassification() == NextTargetClassification.FAILED || item.getClassification() == NextTargetClassification.DELOAD
            ? item.getClassification()
            : NextTargetClassification.HARD,
        item.getDecision() == ProgressionDecision.DELOAD ? ProgressionDecision.DELOAD : ProgressionDecision.REPEAT,
        plannedTargetText(session, item.getExerciseId()),
        "Hold the current target",
        "Conservative candidate repeats the current planned work when fatigue, stress, or uncertainty makes progression less appropriate."
    );
  }

  private ProgressionCandidateDto progressiveCandidate(NextTargetItem item) {
    return new ProgressionCandidateDto(
        item.getExerciseId() + ":progressive",
        item.getExerciseId(),
        item.getExerciseName(),
        "progressive",
        item.getClassification(),
        item.getDecision(),
        item.getTargetText(),
        item.getProgressionLever(),
        "Progressive candidate uses the rules-engine progression because session signals permit forward movement."
    );
  }

  private boolean progressiveAllowed(TrainingSession session, NextTargetItem item) {
    return (item.getDecision() == ProgressionDecision.PROGRESS || item.getDecision() == ProgressionDecision.CHANGE_VARIATION)
        && (session.getRpe() == null || session.getRpe() <= 7)
        && session.getJointStress() != com.densitycoach.sessions.JointStress.HIGH
        && session.getEnergy() != com.densitycoach.sessions.EnergyLevel.LOW;
  }

  private ProgressionAiDecisionContext contextFor(TrainingSession session, List<ProgressionCandidateDto> candidates) {
    var profile = profileService.getOrCreate(session.getUserId());
    return new ProgressionAiDecisionContext(
        session.getUserId(),
        session.getId(),
        session.getTemplateName(),
        sessionSignals(session),
        recentHistory(session),
        exerciseMetadata(candidates),
        profile.getGoal(),
        profile.getExperienceLevel(),
        profile.getTrainingDaysPerWeek(),
        profile.getPreferredSessionMinutes(),
        profile.getEquipment(),
        profile.getConstraintNotes(),
        profile.getProgressionAggressiveness(),
        candidates
    );
  }

  private String sessionSignals(TrainingSession session) {
    var completed = session.getSetLogs().stream().filter(log -> log.getStatus() == SetLogStatus.COMPLETED).count();
    var failed = session.getSetLogs().stream().filter(log -> log.getStatus() == SetLogStatus.FAILED).count();
    var skipped = session.getSetLogs().stream().filter(log -> log.getStatus() == SetLogStatus.SKIPPED).count();
    return "rpe=%s jointStress=%s energy=%s completed=%d failed=%d skipped=%d notes=%s".formatted(
        session.getRpe(),
        session.getJointStress(),
        session.getEnergy(),
        completed,
        failed,
        skipped,
        session.getNotes()
    );
  }

  private String recentHistory(TrainingSession session) {
    return session.getPlannedSets().stream()
        .collect(java.util.stream.Collectors.groupingBy(PlannedSet::getExerciseId, LinkedHashMap::new, java.util.stream.Collectors.toList()))
        .entrySet().stream()
        .map(entry -> {
          var first = entry.getValue().get(0);
          var recent = sessionRepository.findRecentByUserIdAndStatusAndExerciseId(
              session.getUserId(),
              SessionStatus.COMPLETED,
              entry.getKey(),
              session.getId(),
              PageRequest.of(0, 5)
          ).getContent();
          var summaries = recent.stream()
              .map(previous -> "%s rpe=%s stress=%s logs=%d".formatted(
                  previous.getCompletedAt(),
                  previous.getRpe(),
                  previous.getJointStress(),
                  previous.getSetLogs().stream().filter(log -> log.getPlannedSet().getExerciseId().equals(entry.getKey())).count()
              ))
              .toList();
          return first.getExerciseName() + ": " + (summaries.isEmpty() ? "no recent completed sessions" : String.join("; ", summaries));
        })
        .reduce((left, right) -> left + "\n" + right)
        .orElse("No exercise history available.");
  }

  private String exerciseMetadata(List<ProgressionCandidateDto> candidates) {
    return candidates.stream()
        .map(ProgressionCandidateDto::exerciseId)
        .distinct()
        .map(exerciseId -> exerciseCatalogRepository.findById(exerciseId)
            .map(this::metadataLine)
            .orElse(exerciseId + ": catalog metadata unavailable"))
        .reduce((left, right) -> left + "\n" + right)
        .orElse("No exercise metadata available.");
  }

  private String metadataLine(ExerciseCatalogItem item) {
    return "%s: family=%s muscles=%s equipment=%s modality=%s difficulty=%s skillTrack=%s order=%d instructions=%s".formatted(
        item.getId(),
        item.getMovementFamily(),
        item.getPrimaryMuscles(),
        item.getEquipment(),
        item.getModality(),
        item.getDifficulty(),
        item.getSkillTrackName(),
        item.getSkillProgressionOrder(),
        item.getInstructions()
    );
  }

  private String plannedTargetText(TrainingSession session, String exerciseId) {
    var sets = session.getPlannedSets().stream()
        .filter(set -> set.getExerciseId().equals(exerciseId))
        .toList();
    if (sets.isEmpty()) {
      return "Repeat current target";
    }
    var first = sets.get(0);
    return formatTarget(sets.size(), first.getTargetValue(), first.getTargetUnit());
  }

  private String formatTarget(int sets, int value, TargetUnit unit) {
    return sets + "x" + value + (unit == TargetUnit.SECONDS ? " seconds" : "");
  }

  private boolean containsMedicalAdvice(AiProgressionDecisionResult decision) {
    var combined = String.join(" ",
        valueOrDefault(decision.summary(), ""),
        valueOrDefault(decision.rationale(), ""),
        join(decision.coachingCues()),
        join(decision.riskFlags()),
        decision.selections() == null ? "" : decision.selections().stream().map(AiProgressionCandidateSelection::rationale).reduce((left, right) -> left + " " + right).orElse("")
    ).toLowerCase(Locale.ROOT);
    return combined.contains("diagnose")
        || combined.contains("prescribe")
        || combined.contains("medication")
        || combined.contains("treat your injury")
        || combined.contains("ignore pain");
  }

  private int classificationRisk(NextTargetClassification classification) {
    return switch (classification) {
      case FAILED, DELOAD -> 5;
      case HARD -> 4;
      case NORMAL -> 3;
      case EASY -> 2;
    };
  }

  private String hash(ProgressionAiDecisionContext context) {
    try {
      var digest = MessageDigest.getInstance("SHA-256");
      var bytes = digest.digest(context.toString().getBytes(StandardCharsets.UTF_8));
      var builder = new StringBuilder();
      for (byte value : bytes) {
        builder.append(String.format("%02x", value));
      }
      return builder.toString();
    } catch (NoSuchAlgorithmException exception) {
      return "sha256-unavailable";
    }
  }

  private String join(List<String> values) {
    if (values == null || values.isEmpty()) {
      return "";
    }
    return String.join(" ", values.stream().filter(value -> value != null && !value.isBlank()).toList());
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private record ResolvedDecision(NextTarget target, AiProgressionDecisionResult decision) {
  }
}
