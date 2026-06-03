package com.densitycoach.coach;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.densitycoach.exercises.ExerciseCatalogRepository;
import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetDecisionSource;
import com.densitycoach.nexttargets.NextTargetItem;
import com.densitycoach.nexttargets.ProgressionDecision;
import com.densitycoach.profile.TrainingProfile;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.progression.ProgressionProfile;
import com.densitycoach.progression.SessionIntent;
import com.densitycoach.sessions.PlannedSet;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSession;
import com.densitycoach.sessions.TrainingSessionRepository;
import com.densitycoach.templates.IntervalType;
import com.densitycoach.templates.TargetUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class ProgressionAiDecisionEnhancerTest {
  @Mock
  private ProgressionAiService aiService;

  @Mock
  private TrainingProfileService profileService;

  @Mock
  private TrainingSessionRepository sessionRepository;

  @Mock
  private ExerciseCatalogRepository exerciseCatalogRepository;

  @Test
  void acceptsValidBoundedCandidateSelection() {
    var userId = UUID.randomUUID();
    var session = session(userId);
    var baseline = baselineTarget(session);
    stubContext(userId);
    when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(
        NextTargetDecisionSource.AI_ENHANCED,
        "test",
        "model",
        List.of(new AiProgressionCandidateSelection("pull-up", "pull-up:conservative", "RPE makes a repeat safer.")),
        "Repeat this target.",
        "High specificity beats generic progression.",
        List.of("Keep reps crisp."),
        List.of(),
        0.82,
        null
    ));

    var enhancer = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500);

    var result = enhancer.enhance(session, baseline);

    assertThat(result.target().getDecisionSource()).isEqualTo(NextTargetDecisionSource.AI_ENHANCED);
    assertThat(result.target().getExerciseTargets().get(0).getDecision()).isEqualTo(ProgressionDecision.REPEAT);
    assertThat(result.target().getExerciseTargets().get(0).getTargetText()).isEqualTo("10x4");
  }

  @Test
  void rejectsUnknownCandidateSelectionAndKeepsBaseline() {
    var userId = UUID.randomUUID();
    var session = session(userId);
    var baseline = baselineTarget(session);
    stubContext(userId);
    when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(
        NextTargetDecisionSource.AI_ENHANCED,
        "test",
        "model",
        List.of(new AiProgressionCandidateSelection("pull-up", "pull-up:invented", "Invented target.")),
        "Invented target.",
        "Invented target.",
        List.of(),
        List.of(),
        0.9,
        null
    ));

    var enhancer = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500);

    var result = enhancer.enhance(session, baseline);

    assertThat(result.target()).isSameAs(baseline);
    assertThat(result.target().getDecisionSource()).isEqualTo(NextTargetDecisionSource.AI_REJECTED);
    assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_REJECTED);
  }

  private void stubContext(UUID userId) {
    when(profileService.getOrCreate(userId)).thenReturn(new TrainingProfile(userId));
    when(sessionRepository.findRecentByUserIdAndStatusAndExerciseId(any(), any(SessionStatus.class), any(), any(), any(Pageable.class)))
        .thenReturn(Page.empty());
    when(exerciseCatalogRepository.findById(any())).thenReturn(Optional.empty());
  }

  private TrainingSession session(UUID userId) {
    var session = new TrainingSession("pull-a", "Pull A", IntervalType.EMOM, null, userId, null, SessionIntent.NORMAL);
    ReflectionTestUtils.setField(session, "id", UUID.randomUUID());
    session.addPlannedSet(new PlannedSet(
        "pull-up",
        "Pull-Up",
        1,
        1,
        4,
        TargetUnit.REPS,
        ProgressionProfile.PULL_UPS,
        "Pull-Up",
        "Pull-Up",
        2,
        null,
        false
    ));
    for (var set = 2; set <= 10; set += 1) {
      session.addPlannedSet(new PlannedSet("pull-up", "Pull-Up", set, set, 4, TargetUnit.REPS, ProgressionProfile.PULL_UPS));
    }
    session.complete(7, null, null, null, null);
    return session;
  }

  private NextTarget baselineTarget(TrainingSession session) {
    var target = new NextTarget(
        "pull-a",
        "Pull A",
        "SESSION",
        "Overall session",
        NextTargetClassification.NORMAL,
        ProgressionDecision.PROGRESS,
        "11x4",
        "Add 1 conservative set",
        "Clean completion supports progression.",
        null,
        0.88,
        session.getId(),
        session.getUserId()
    );
    target.addExerciseTarget(new NextTargetItem(
        "pull-up",
        "Pull-Up",
        NextTargetClassification.NORMAL,
        ProgressionDecision.PROGRESS,
        "11x4",
        "Add 1 conservative set",
        "Clean completion supports progression.",
        null,
        0.88,
        1
    ));
    return target;
  }
}
