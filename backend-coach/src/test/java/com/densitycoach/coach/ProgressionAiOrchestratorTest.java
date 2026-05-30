package com.densitycoach.coach;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetRepository;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.profile.TrainingProfile;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.progression.SessionIntent;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.IntervalType;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProgressionAiOrchestratorTest {
  @Mock
  private ProgressionAiService aiService;

  @Mock
  private AiProgressionAdviceRepository repository;

  @Mock
  private TrainingProfileService profileService;

  @Mock
  private TrainingSessionRepository sessionRepository;

  @Mock
  private NextTargetRepository nextTargetRepository;

  @Mock
  private ApplicationEventPublisher eventPublisher;

  @Test
  void publishesAdviceRequestForAfterCommitProcessing() {
    var orchestrator = new ProgressionAiOrchestrator(aiService, repository, profileService, sessionRepository, nextTargetRepository, eventPublisher);
    var session = session(UUID.randomUUID());
    var target = target(session.getId());

    orchestrator.captureAdvice(session, target);

    var captor = ArgumentCaptor.forClass(ProgressionAiAdviceRequested.class);
    verify(eventPublisher).publishEvent(captor.capture());
    assertThat(captor.getValue().sessionId()).isEqualTo(session.getId());
    assertThat(captor.getValue().nextTargetId()).isEqualTo(target.getId());
  }

  @Test
  void rejectsMedicalAdviceEvenWhenAiIsEnabled() {
    var orchestrator = new ProgressionAiOrchestrator(aiService, repository, profileService, sessionRepository, nextTargetRepository, eventPublisher);
    var userId = UUID.randomUUID();
    var session = session(userId);
    var target = target(session.getId());
    when(sessionRepository.findById(session.getId())).thenReturn(java.util.Optional.of(session));
    when(nextTargetRepository.findById(target.getId())).thenReturn(java.util.Optional.of(target));
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(aiService.enrich(any())).thenReturn(new AiProgressionAdviceResult(
        AiAdviceStatus.GENERATED,
        "test",
        "model",
        "Prescribe medication and keep progressing.",
        "Ignore pain and add work.",
        List.of("Ignore pain"),
        List.of(),
        "increase volume",
        0.92,
        null
    ));

    orchestrator.handleAdviceRequested(new ProgressionAiAdviceRequested(session.getId(), target.getId()));

    var captor = ArgumentCaptor.forClass(AiProgressionAdviceRecord.class);
    verify(repository).save(captor.capture());
    assertThat(captor.getValue().getStatus()).isEqualTo(AiAdviceStatus.REJECTED);
    assertThat(captor.getValue().isAcceptedAdjustment()).isFalse();
  }

  @Test
  void storesDisabledFallbackWithoutChangingTargets() {
    var orchestrator = new ProgressionAiOrchestrator(aiService, repository, profileService, sessionRepository, nextTargetRepository, eventPublisher);
    var userId = UUID.randomUUID();
    var session = session(userId);
    var target = target(session.getId());
    when(sessionRepository.findById(session.getId())).thenReturn(java.util.Optional.of(session));
    when(nextTargetRepository.findById(target.getId())).thenReturn(java.util.Optional.of(target));
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(aiService.enrich(any())).thenReturn(AiProgressionAdviceResult.disabled("disabled", "deterministic", target.getTargetText()));

    orchestrator.handleAdviceRequested(new ProgressionAiAdviceRequested(session.getId(), target.getId()));

    var captor = ArgumentCaptor.forClass(AiProgressionAdviceRecord.class);
    verify(repository).save(captor.capture());
    assertThat(captor.getValue().getStatus()).isEqualTo(AiAdviceStatus.DISABLED);
    assertThat(captor.getValue().getSummary()).contains("AI coach is disabled");
  }

  @Test
  void rejectsSuggestedAdjustmentsThatConflictWithDeterministicDecision() {
    var orchestrator = new ProgressionAiOrchestrator(aiService, repository, profileService, sessionRepository, nextTargetRepository, eventPublisher);
    var userId = UUID.randomUUID();
    var session = session(userId);
    var target = target(session.getId(), NextTargetClassification.FAILED, ProgressionDecision.DELOAD);
    when(sessionRepository.findById(session.getId())).thenReturn(java.util.Optional.of(session));
    when(nextTargetRepository.findById(target.getId())).thenReturn(java.util.Optional.of(target));
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(aiService.enrich(any())).thenReturn(new AiProgressionAdviceResult(
        AiAdviceStatus.GENERATED,
        "test",
        "model",
        "Keep pushing.",
        "Add extra work despite the failed session.",
        List.of("Add more reps"),
        List.of(),
        "increase volume",
        0.92,
        null
    ));

    orchestrator.handleAdviceRequested(new ProgressionAiAdviceRequested(session.getId(), target.getId()));

    var captor = ArgumentCaptor.forClass(AiProgressionAdviceRecord.class);
    verify(repository).save(captor.capture());
    assertThat(captor.getValue().getStatus()).isEqualTo(AiAdviceStatus.REJECTED);
    assertThat(captor.getValue().isAcceptedAdjustment()).isFalse();
  }

  private TrainingSession session(UUID userId) {
    var session = new TrainingSession("pull-a", "Pull A", IntervalType.EMOM, null, userId, null, SessionIntent.NORMAL);
    ReflectionTestUtils.setField(session, "id", UUID.randomUUID());
    return session;
  }

  private NextTarget target(UUID sessionId) {
    return target(sessionId, NextTargetClassification.NORMAL, ProgressionDecision.PROGRESS);
  }

  private NextTarget target(UUID sessionId, NextTargetClassification classification, ProgressionDecision decision) {
    var target = new NextTarget(
        "pull-a",
        "Pull A",
        "pull-up",
        "Pull-Up",
        classification,
        decision,
        "10x5 Pull-Up",
        "Add one rep",
        "Clean completion supports progression.",
        null,
        0.88,
        sessionId,
        UUID.randomUUID()
    );
    ReflectionTestUtils.setField(target, "id", UUID.randomUUID());
    return target;
  }
}
