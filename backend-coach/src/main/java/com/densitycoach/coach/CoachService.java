package com.densitycoach.coach;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CoachService {
  private final AiProgressionAdviceRepository adviceRepository;
  private final TrainingSessionRepository sessionRepository;
  private final NextTargetService nextTargetService;
  private final TrainingProfileService profileService;
  private final CurrentUser currentUser;
  private final boolean aiEnabled;

  public CoachService(
      AiProgressionAdviceRepository adviceRepository,
      TrainingSessionRepository sessionRepository,
      NextTargetService nextTargetService,
      TrainingProfileService profileService,
      CurrentUser currentUser,
      @Value("${density.ai.enabled:false}") boolean aiEnabled
  ) {
    this.adviceRepository = adviceRepository;
    this.sessionRepository = sessionRepository;
    this.nextTargetService = nextTargetService;
    this.profileService = profileService;
    this.currentUser = currentUser;
    this.aiEnabled = aiEnabled;
  }

  @Transactional
  public CoachInsightDto today() {
    var userId = currentUser.id();
    var profile = profileService.getOrCreate(userId);
    var latestSession = sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(userId, SessionStatus.COMPLETED, Pageable.ofSize(1))
        .stream()
        .findFirst();
    if (latestSession.isEmpty()) {
      return new CoachInsightDto(
          "Start with a clean baseline",
          "Log one complete routine so Density Coach can generate your first user-specific target.",
          "No target yet",
          profile.getGoal(),
          List.of("Pick a routine that fits your available equipment.", "Log RPE and joint stress after the session."),
          List.of(),
          AiAdviceStatus.FALLBACK,
          null,
          Instant.now()
      );
    }
    return insightFor(latestSession.get(), profile.getGoal());
  }

  @Transactional
  public CoachInsightDto session(UUID sessionId) {
    var session = sessionRepository.findById(sessionId)
        .filter(item -> item.getUserId() != null && item.getUserId().equals(currentUser.id()))
        .orElseThrow(() -> new com.densitycoach.common.errors.NotFoundException("Session not found: " + sessionId));
    return insightFor(session, profileService.getOrCreate(currentUser.id()).getGoal());
  }

  private CoachInsightDto insightFor(TrainingSession session, String profileGoal) {
    var target = nextTargetService.getForSession(session);
    var advice = adviceRepository.findFirstByUserIdAndSessionIdOrderByCreatedAtDesc(currentUser.id(), session.getId())
        .map(AiProgressionAdviceDto::from);

    if (advice.isPresent()) {
      var item = advice.get();
      return new CoachInsightDto(
          headlineFor(item.status()),
          item.personalizedExplanation(),
          target.getTargetText(),
          profileGoal,
          item.coachingCues(),
          item.riskFlags(),
          item.status(),
          session.getId(),
          item.createdAt()
      );
    }

    if (aiEnabled) {
      return new CoachInsightDto(
          "Coach insight generating",
          "Your summary and next target are ready. The private AI coach is preparing personalized cues in the background.",
          target.getTargetText(),
          profileGoal,
          List.of("Refresh will update this card when the coach insight is ready.", "Use the deterministic target while the AI layer finishes."),
          target.getSafetyNote() == null ? List.of() : List.of(target.getSafetyNote()),
          AiAdviceStatus.PENDING,
          session.getId(),
          target.getCreatedAt()
      );
    }

    return new CoachInsightDto(
        "Rules engine coach note",
        target.getWhyThisTarget(),
        target.getTargetText(),
        profileGoal,
        List.of("Use this as the next session target.", "Keep RPE and joint stress honest for the next adjustment."),
        target.getSafetyNote() == null ? List.of() : List.of(target.getSafetyNote()),
        AiAdviceStatus.FALLBACK,
        session.getId(),
        target.getCreatedAt()
    );
  }

  private String headlineFor(AiAdviceStatus status) {
    return switch (status) {
      case PENDING -> "Coach insight generating";
      case GENERATED -> "Coach insight";
      case REJECTED -> "Coach insight guarded";
      case ERROR -> "AI unavailable";
      case DISABLED -> "Deterministic coach";
      case FALLBACK -> "Fallback coach";
    };
  }
}
