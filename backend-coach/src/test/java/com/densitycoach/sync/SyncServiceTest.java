package com.densitycoach.sync;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.ConflictException;
import com.densitycoach.exercises.ExerciseCatalogService;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.progress.ProgressService;
import com.densitycoach.sessions.SessionService;
import com.densitycoach.templates.WorkoutTemplateService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SyncServiceTest {
  @Mock
  private SyncMutationAuditRepository auditRepository;
  @Mock
  private WorkoutTemplateService templateService;
  @Mock
  private ExerciseCatalogService exerciseCatalogService;
  @Mock
  private TrainingProfileService profileService;
  @Mock
  private NextTargetService nextTargetService;
  @Mock
  private SessionService sessionService;
  @Mock
  private ProgressService progressService;
  @Mock
  private CurrentUser currentUser;
  @Mock
  private org.springframework.transaction.PlatformTransactionManager transactionManager;

  @Test
  void duplicateMutationsReturnAuditResultWithoutReplaying() {
    var userId = UUID.randomUUID();
    var audit = new SyncMutationAudit(userId, "complete-1", SyncMutationOperation.COMPLETE_SESSION);
    audit.mark(SyncMutationStatus.APPLIED, "session-1", "{\"ok\":true}", null);
    when(currentUser.id()).thenReturn(userId);
    when(auditRepository.findByUserIdAndClientMutationId(userId, "complete-1")).thenReturn(Optional.of(audit));

    var result = service().apply(new SyncBatchRequestDto(List.of(completeMutation("complete-1", UUID.randomUUID())), Map.of()));

    assertThat(result.results()).hasSize(1);
    assertThat(result.results().get(0).status()).isEqualTo(SyncMutationStatus.DUPLICATE);
    assertThat(result.results().get(0).serverEntityId()).isEqualTo("session-1");
    verify(sessionService, never()).completeSession(any(), any());
  }

  @Test
  void completeSessionConflictIsReturnedAndAuditedWithoutDiscardingQueue() {
    var userId = UUID.randomUUID();
    var sessionId = UUID.randomUUID();
    when(currentUser.id()).thenReturn(userId);
    when(auditRepository.findByUserIdAndClientMutationId(userId, "complete-1")).thenReturn(Optional.empty());
    when(sessionService.completeSession(any(), any())).thenThrow(new ConflictException("Session is not active"));

    var result = service().apply(new SyncBatchRequestDto(List.of(completeMutation("complete-1", sessionId)), Map.of()));

    assertThat(result.conflicts()).hasSize(1);
    assertThat(result.results().get(0).status()).isEqualTo(SyncMutationStatus.CONFLICT);
    assertThat(result.results().get(0).error()).isEqualTo("Session is not active");
    var captor = ArgumentCaptor.forClass(SyncMutationAudit.class);
    verify(auditRepository).save(captor.capture());
    assertThat(captor.getValue().getStatus()).isEqualTo(SyncMutationStatus.CONFLICT);
    assertThat(captor.getValue().getError()).isEqualTo("Session is not active");
  }

  private SyncService service() {
    return new SyncService(
        auditRepository,
        templateService,
        exerciseCatalogService,
        profileService,
        nextTargetService,
        sessionService,
        progressService,
        currentUser,
        new ObjectMapper().findAndRegisterModules(),
        transactionManager,
        jakarta.validation.Validation.buildDefaultValidatorFactory().getValidator(),
        org.mockito.Mockito.mock(com.densitycoach.training.TrainingWorkspaceService.class),
        org.mockito.Mockito.mock(com.densitycoach.exercises.CustomExerciseService.class),
        org.mockito.Mockito.mock(com.densitycoach.auth.AppUserRepository.class)
    );
  }

  private SyncMutationDto completeMutation(String id, UUID sessionId) {
    return new SyncMutationDto(
        id,
        SyncMutationOperation.COMPLETE_SESSION,
        null,
        sessionId.toString(),
        Map.of("rpe", 7, "jointStress", "NONE", "energy", "NORMAL"),
        Instant.parse("2026-06-27T09:20:00Z")
    );
  }
}
