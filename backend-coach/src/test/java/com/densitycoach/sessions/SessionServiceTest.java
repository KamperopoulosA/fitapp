package com.densitycoach.sessions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.densitycoach.coach.AiProgressionDecisionResult;
import com.densitycoach.coach.EnhancedProgressionTarget;
import com.densitycoach.coach.ProgressionAiDecisionEnhancer;
import com.densitycoach.nexttargets.NextTarget;
import com.densitycoach.nexttargets.NextTargetClassification;
import com.densitycoach.nexttargets.NextTargetDecisionSource;
import com.densitycoach.nexttargets.NextTargetDto;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.progression.ProgressionEngine;
import com.densitycoach.auth.CurrentUser;
import com.densitycoach.coach.ProgressionAiOrchestrator;
import com.densitycoach.summaries.SessionSummaryDto;
import com.densitycoach.summaries.SessionSummaryService;
import com.densitycoach.templates.IntervalType;
import com.densitycoach.templates.WorkoutTemplateService;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SessionServiceTest {
  @Mock
  private TrainingSessionRepository sessionRepository;

  @Mock
  private WorkoutTemplateService templateService;

  @Mock
  private NextTargetService nextTargetService;

  @Mock
  private SessionSummaryService summaryService;

  @Mock
  private ProgressionEngine progressionEngine;

  @Mock
  private ProgressionAiDecisionEnhancer progressionAiDecisionEnhancer;

  @Mock
  private ProgressionAiOrchestrator progressionAiOrchestrator;

  @Mock
  private CurrentUser currentUser;

  @InjectMocks
  private SessionService sessionService;

  @Test
  void completionDelegatesNextTargetGenerationAndBuildsSummary() {
    var sessionId = UUID.randomUUID();
    var owner = UUID.randomUUID();
    when(currentUser.id()).thenReturn(owner);
    var session = new TrainingSession("push-b", "Push B", IntervalType.DENSITY, null, owner);
    var nextTarget = new NextTarget(
        "push-b",
        "Push B",
        "weighted-dips",
        "Weighted Dips",
        NextTargetClassification.HARD,
        "18x7 + 2x6",
        "Convert 2 sets into 7s",
        "Reps dropped near the end, so convert misses gradually.",
        0.9,
        session.getId()
    );
    var summary = new SessionSummaryDto(
        sessionId,
        "Push B",
        "Weighted Dips",
        "20 sets x 7 REPS",
        "16x7 REPS + 4x6 REPS",
        null,
        java.util.List.of(),
        java.util.List.of(),
        8,
        null,
        null,
        "HARD",
        "Faded late",
        null,
        java.util.List.of(),
        NextTargetDto.from(nextTarget)
    );

    when(sessionRepository.findById(sessionId)).thenReturn(java.util.Optional.of(session));
    when(progressionEngine.generateNextTarget(session)).thenReturn(nextTarget);
    when(progressionAiDecisionEnhancer.enhance(session, nextTarget)).thenReturn(new EnhancedProgressionTarget(
        nextTarget,
        AiProgressionDecisionResult.deterministic("disabled", "deterministic-fallback", "AI disabled"),
        "context-hash",
        0
    ));
    when(nextTargetService.save(nextTarget, session)).thenReturn(nextTarget);
    when(summaryService.summarize(session, nextTarget)).thenReturn(summary);

    var result = sessionService.completeSession(sessionId, new CompleteSessionRequest(8, "HARD", "Faded late"));

    assertThat(result).isSameAs(summary);
    assertThat(session.getStatus()).isEqualTo(SessionStatus.COMPLETED);
    assertThat(session.getRpe()).isEqualTo(8);
    assertThat(session.getDifficulty()).isEqualTo("HARD");
    assertThat(session.getNotes()).isEqualTo("Faded late");
    verify(progressionEngine).generateNextTarget(session);
    verify(nextTargetService).save(nextTarget, session);
    verify(progressionAiOrchestrator).captureDecisionAudit(
        session,
        nextTarget,
        AiProgressionDecisionResult.deterministic("disabled", "deterministic-fallback", "AI disabled"),
        "context-hash",
        0
    );
    verify(progressionAiOrchestrator).captureAdvice(session, nextTarget);
    verify(summaryService).summarize(session, nextTarget);
  }
}
