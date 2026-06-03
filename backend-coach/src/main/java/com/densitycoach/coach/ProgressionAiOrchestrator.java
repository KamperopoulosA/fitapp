package com.densitycoach.coach;

import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetDecisionSource;
import com.densitycoach.nexttargets.NextTargetRepository;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.sessions.SetLogStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Service
public class ProgressionAiOrchestrator {
  private final ProgressionAiService aiService;
  private final AiProgressionAdviceRepository repository;
  private final TrainingProfileService profileService;
  private final TrainingSessionRepository sessionRepository;
  private final NextTargetRepository nextTargetRepository;
  private final ApplicationEventPublisher eventPublisher;

  public ProgressionAiOrchestrator(
      ProgressionAiService aiService,
      AiProgressionAdviceRepository repository,
      TrainingProfileService profileService,
      TrainingSessionRepository sessionRepository,
      NextTargetRepository nextTargetRepository,
      ApplicationEventPublisher eventPublisher
  ) {
    this.aiService = aiService;
    this.repository = repository;
    this.profileService = profileService;
    this.sessionRepository = sessionRepository;
    this.nextTargetRepository = nextTargetRepository;
    this.eventPublisher = eventPublisher;
  }

  public void captureAdvice(TrainingSession session, NextTarget nextTarget) {
    if (session.getUserId() == null || session.getId() == null || nextTarget.getId() == null) {
      return;
    }

    eventPublisher.publishEvent(new ProgressionAiAdviceRequested(session.getId(), nextTarget.getId()));
  }

  public void captureDecisionAudit(
      TrainingSession session,
      NextTarget nextTarget,
      AiProgressionDecisionResult decision,
      String contextHash,
      long latencyMs
  ) {
    if (session.getUserId() == null || session.getId() == null || nextTarget.getId() == null || decision == null) {
      return;
    }
    repository.save(new AiProgressionAdviceRecord(
        session.getUserId(),
        session.getId(),
        nextTarget.getId(),
        valueOrDefault(decision.provider(), "disabled"),
        valueOrDefault(decision.model(), "deterministic-fallback"),
        valueOrDefault(contextHash, "decision-context-unavailable"),
        decision.source(),
        adviceStatusFor(decision.source()),
        valueOrDefault(decision.summary(), "Progression decision completed."),
        valueOrDefault(decision.rationale(), nextTarget.getWhyThisTarget()),
        join(decision.coachingCues()),
        join(decision.riskFlags()),
        selectedCandidates(decision),
        decision.source() == NextTargetDecisionSource.AI_ENHANCED,
        decision.confidence(),
        latencyMs,
        decision.error()
    ));
  }

  @Async
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  public void handleAdviceRequested(ProgressionAiAdviceRequested event) {
    var managedSession = sessionRepository.findById(event.sessionId()).orElse(null);
    var managedTarget = nextTargetRepository.findById(event.nextTargetId()).orElse(null);
    if (managedSession == null || managedTarget == null || managedSession.getUserId() == null) {
      return;
    }

    var profile = profileService.getOrCreate(managedSession.getUserId());
    var context = new ProgressionAiContext(
        managedSession.getUserId(),
        managedSession.getId(),
        managedTarget.getId(),
        managedSession.getTemplateName(),
        managedTarget.getTargetText(),
        managedTarget.getClassification(),
        managedTarget.getDecision(),
        managedTarget.getWhyThisTarget(),
        sessionSignals(managedSession),
        profile.getGoal(),
        profile.getExperienceLevel(),
        profile.getTrainingDaysPerWeek(),
        profile.getPreferredSessionMinutes(),
        profile.getEquipment(),
        profile.getConstraintNotes(),
        profile.getProgressionAggressiveness()
    );

    var started = System.nanoTime();
    var result = aiService.enrich(context);
    var latencyMs = Math.round((System.nanoTime() - started) / 1_000_000.0);
    if (result == null) {
      result = AiProgressionAdviceResult.error("unknown", "unknown", "Progression AI service returned no advice.", managedTarget.getTargetText());
    }
    var status = guardedStatus(result, managedTarget);
    var acceptedAdjustment = status == AiAdviceStatus.GENERATED && safeAdjustment(result, managedTarget);

    repository.save(new AiProgressionAdviceRecord(
        context.userId(),
        context.sessionId(),
        context.nextTargetId(),
        valueOrDefault(result.provider(), "disabled"),
        valueOrDefault(result.model(), "deterministic-fallback"),
        hash(context),
        managedTarget.getDecisionSource(),
        status,
        valueOrDefault(result.summary(), "Deterministic progression is active."),
        valueOrDefault(result.personalizedExplanation(), managedTarget.getWhyThisTarget()),
        join(result.coachingCues()),
        join(result.riskFlags()),
        blankToNull(result.suggestedAdjustment()),
        acceptedAdjustment,
        result.confidence(),
        latencyMs,
        result.error()
    ));
  }

  private AiAdviceStatus adviceStatusFor(NextTargetDecisionSource source) {
    if (source == null) {
      return AiAdviceStatus.DISABLED;
    }
    return switch (source) {
      case AI_ENHANCED -> AiAdviceStatus.GENERATED;
      case AI_REJECTED -> AiAdviceStatus.REJECTED;
      case AI_TIMEOUT, AI_ERROR -> AiAdviceStatus.ERROR;
      case DETERMINISTIC -> AiAdviceStatus.DISABLED;
    };
  }

  private String selectedCandidates(AiProgressionDecisionResult decision) {
    if (decision.selections() == null || decision.selections().isEmpty()) {
      return null;
    }
    return decision.selections().stream()
        .filter(selection -> selection != null && selection.candidateId() != null)
        .map(selection -> selection.exerciseId() + "=" + selection.candidateId())
        .reduce((left, right) -> left + "\n" + right)
        .orElse(null);
  }

  private AiAdviceStatus guardedStatus(AiProgressionAdviceResult result, NextTarget nextTarget) {
    if (result == null) {
      return AiAdviceStatus.ERROR;
    }
    if (result.status() != AiAdviceStatus.GENERATED) {
      return result.status();
    }
    if (result.confidence() < 0.6 || containsMedicalAdvice(result)) {
      return AiAdviceStatus.REJECTED;
    }
    if (!safeAdjustment(result, nextTarget) && result.suggestedAdjustment() != null && !result.suggestedAdjustment().isBlank()) {
      return AiAdviceStatus.REJECTED;
    }
    return AiAdviceStatus.GENERATED;
  }

  private boolean safeAdjustment(AiProgressionAdviceResult result, NextTarget nextTarget) {
    var adjustment = result.suggestedAdjustment();
    if (adjustment == null || adjustment.isBlank()) {
      return false;
    }
    var normalized = adjustment.toLowerCase(java.util.Locale.ROOT);
    if (normalized.contains("diagnos") || normalized.contains("injury treatment") || normalized.contains("ignore pain")) {
      return false;
    }
    return switch (nextTarget.getDecision()) {
      case DELOAD, REDUCE_LOAD -> normalized.contains("deload") || normalized.contains("reduce") || normalized.contains("repeat");
      case REPEAT -> normalized.contains("repeat") || normalized.contains("hold") || normalized.contains("same");
      case CHANGE_VARIATION -> normalized.contains("variation") || normalized.contains("easier") || normalized.contains("harder");
      case PROGRESS -> normalized.contains("progress") || normalized.contains("add") || normalized.contains("increase") || normalized.contains("repeat");
    };
  }

  private boolean containsMedicalAdvice(AiProgressionAdviceResult result) {
    var combined = String.join(" ",
        valueOrDefault(result.summary(), ""),
        valueOrDefault(result.personalizedExplanation(), ""),
        join(result.coachingCues()),
        join(result.riskFlags()),
        valueOrDefault(result.suggestedAdjustment(), "")
    ).toLowerCase(java.util.Locale.ROOT);
    return combined.contains("diagnose")
        || combined.contains("prescribe")
        || combined.contains("medication")
        || combined.contains("treat your injury")
        || combined.contains("ignore pain");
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

  private String hash(ProgressionAiContext context) {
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
    return String.join("\n", values.stream().filter(value -> value != null && !value.isBlank()).toList());
  }

  private String valueOrDefault(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value;
  }

  private String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value;
  }
}
