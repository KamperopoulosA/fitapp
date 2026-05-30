package com.densitycoach.coach;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.profile.TrainingProfile;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.sessions.EnergyLevel;
import com.densitycoach.sessions.JointStress;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.IntervalType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class CoachServiceTest {
  @Mock
  private AiProgressionAdviceRepository adviceRepository;

  @Mock
  private TrainingSessionRepository sessionRepository;

  @Mock
  private NextTargetService nextTargetService;

  @Mock
  private TrainingProfileService profileService;

  @Mock
  private CurrentUser currentUser;

  @Test
  void reportsPendingInsightWhenAiIsEnabledAndAdviceHasNotArrivedYet() {
    var userId = UUID.randomUUID();
    var session = completedSession(userId);
    var target = target(session.getId());
    when(currentUser.id()).thenReturn(userId);
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(userId, SessionStatus.COMPLETED, Pageable.ofSize(1)))
        .thenReturn(new PageImpl<>(List.of(session)));
    when(nextTargetService.getForSession(session)).thenReturn(target);
    when(adviceRepository.findFirstByUserIdAndSessionIdOrderByCreatedAtDesc(userId, session.getId())).thenReturn(Optional.empty());

    var service = new CoachService(adviceRepository, sessionRepository, nextTargetService, profileService, currentUser, true);

    var insight = service.today();

    assertThat(insight.aiStatus()).isEqualTo(AiAdviceStatus.PENDING);
    assertThat(insight.headline()).isEqualTo("Coach insight generating");
    assertThat(insight.nextTargetText()).isEqualTo(target.getTargetText());
  }

  @Test
  void fallsBackToRulesEngineWhenAiIsDisabledAndNoAdviceExists() {
    var userId = UUID.randomUUID();
    var session = completedSession(userId);
    var target = target(session.getId());
    when(currentUser.id()).thenReturn(userId);
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(sessionRepository.findAllByUserIdAndStatusOrderByStartedAtDesc(userId, SessionStatus.COMPLETED, Pageable.ofSize(1)))
        .thenReturn(new PageImpl<>(List.of(session)));
    when(nextTargetService.getForSession(session)).thenReturn(target);
    when(adviceRepository.findFirstByUserIdAndSessionIdOrderByCreatedAtDesc(userId, session.getId())).thenReturn(Optional.empty());

    var service = new CoachService(adviceRepository, sessionRepository, nextTargetService, profileService, currentUser, false);

    var insight = service.today();

    assertThat(insight.aiStatus()).isEqualTo(AiAdviceStatus.FALLBACK);
    assertThat(insight.summary()).isEqualTo(target.getWhyThisTarget());
  }

  private TrainingSession completedSession(UUID userId) {
    var session = new TrainingSession("pull-a", "Pull A", IntervalType.EMOM, null, userId, null, null);
    ReflectionTestUtils.setField(session, "id", UUID.randomUUID());
    session.complete(7, JointStress.NONE, EnergyLevel.NORMAL, null, null);
    return session;
  }

  private NextTarget target(UUID sessionId) {
    var target = new NextTarget(
        "pull-a",
        "Pull A",
        "pull-up",
        "Pull-Up",
        NextTargetClassification.NORMAL,
        "10x5 Pull-Up",
        "Add one rep",
        "Clean completion supports progression.",
        0.88,
        sessionId
    );
    ReflectionTestUtils.setField(target, "id", UUID.randomUUID());
    return target;
  }
}
