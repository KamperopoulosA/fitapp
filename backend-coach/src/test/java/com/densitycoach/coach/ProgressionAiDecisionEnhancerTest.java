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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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

  @Test void duplicateMismatchedAndNullSelectionsNeverOverrideBaseline() {
    var session = session(UUID.randomUUID()); stubContext(session.getUserId());
    var valid = new AiProgressionCandidateSelection("pull-up", "pull-up:baseline", "Repeat safely");
    for (var selections : List.of(List.of(valid, valid), List.of(new AiProgressionCandidateSelection("wrong-exercise", "pull-up:baseline", "Repeat")), java.util.Arrays.<AiProgressionCandidateSelection>asList(valid, null))) {
      var baseline = baselineTarget(session);
      when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(NextTargetDecisionSource.AI_ENHANCED, "test", "test", selections, "Repeat", "Repeat", List.of(), List.of(), .9, null));
      try (var enhancer = new EnhancerResource(new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500))) {
        assertThat(enhancer.value.enhance(session, baseline).decision().source()).isEqualTo(NextTargetDecisionSource.AI_REJECTED);
      }
    }
  }
  private static final class EnhancerResource implements AutoCloseable {
    final ProgressionAiDecisionEnhancer value;
    EnhancerResource(ProgressionAiDecisionEnhancer value) { this.value = value; }
    public void close() { value.close(); }
  }

  @ParameterizedTest
  @ValueSource(doubles = {0.0, 0.64, -1.0, 1.01, Double.NaN, Double.POSITIVE_INFINITY})
  void rejectsInvalidOrLowConfidence(double confidence) {
    var session = session(UUID.randomUUID()); var baseline = baselineTarget(session); stubContext(session.getUserId());
    when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(NextTargetDecisionSource.AI_ENHANCED, "test", "test",
        List.of(new AiProgressionCandidateSelection("pull-up", "pull-up:baseline", "Keep target")), "Keep target", "Keep target", List.of(), List.of(), confidence, null));
    var result = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500).enhance(session, baseline);
    assertThat(result.target()).isSameAs(baseline); assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_REJECTED);
  }

  @Test void acceptsExactlyTheMinimumConfidence() {
    var session = session(UUID.randomUUID()); var baseline = baselineTarget(session); stubContext(session.getUserId());
    when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(NextTargetDecisionSource.AI_ENHANCED, "test", "test",
        List.of(new AiProgressionCandidateSelection("pull-up", "pull-up:baseline", "Keep target")), "Keep target", "Keep target", List.of(), List.of(), 0.65, null));
    var result = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500).enhance(session, baseline);
    assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_ENHANCED);
    assertThat(result.target().getExerciseTargets().get(0).getTargetText()).isEqualTo("11x4");
  }

  @Test void providerExceptionAndTimeoutUseBaseline() {
    var session = session(UUID.randomUUID()); var baseline = baselineTarget(session); stubContext(session.getUserId());
    when(aiService.recommend(any())).thenThrow(new IllegalStateException("Unavailable"));
    var result = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500).enhance(session, baseline);
    assertThat(result.target()).isSameAs(baseline); assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_ERROR);
    org.mockito.Mockito.doAnswer(invocation -> { Thread.sleep(150); return null; }).when(aiService).recommend(any());
    result = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 5).enhance(session, baseline);
    assertThat(result.target()).isSameAs(baseline); assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_TIMEOUT);
  }

  @ParameterizedTest
  @ValueSource(strings = {"ignore pain", "medication", "diagnose", "treat your injury", "prescribe"})
  void rejectsMedicalInstructionsEvenWithHighConfidence(String phrase) {
    var session = session(UUID.randomUUID()); var baseline = baselineTarget(session); stubContext(session.getUserId());
    when(aiService.recommend(any())).thenReturn(new AiProgressionDecisionResult(NextTargetDecisionSource.AI_ENHANCED, "test", "test",
        List.of(new AiProgressionCandidateSelection("pull-up", "pull-up:baseline", phrase)), "Target", "Target", List.of(), List.of(), 0.99, null));
    var result = new ProgressionAiDecisionEnhancer(aiService, profileService, sessionRepository, exerciseCatalogRepository, true, 2500).enhance(session, baseline);
    assertThat(result.target()).isSameAs(baseline);
    assertThat(result.decision().source()).isEqualTo(NextTargetDecisionSource.AI_REJECTED);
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
