package com.densitycoach.sync;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.ConflictException;
import com.densitycoach.common.errors.NotFoundException;
import com.densitycoach.exercises.ExerciseCatalogService;
import com.densitycoach.nexttargets.NextTargetService;
import com.densitycoach.profile.TrainingProfileService;
import com.densitycoach.profile.UpdateTrainingProfileRequest;
import com.densitycoach.progress.ProgressService;
import com.densitycoach.sessions.CompleteSessionRequest;
import com.densitycoach.sessions.LogSetRequest;
import com.densitycoach.sessions.SessionService;
import com.densitycoach.sessions.StartSessionRequest;
import com.densitycoach.sessions.UpdateSetLogRequest;
import com.densitycoach.templates.UpsertTemplateRequest;
import com.densitycoach.templates.WorkoutTemplateService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SyncService {
  private final SyncMutationAuditRepository auditRepository;
  private final WorkoutTemplateService templateService;
  private final ExerciseCatalogService exerciseCatalogService;
  private final TrainingProfileService profileService;
  private final NextTargetService nextTargetService;
  private final SessionService sessionService;
  private final ProgressService progressService;
  private final CurrentUser currentUser;
  private final ObjectMapper objectMapper;

  public SyncService(
      SyncMutationAuditRepository auditRepository,
      WorkoutTemplateService templateService,
      ExerciseCatalogService exerciseCatalogService,
      TrainingProfileService profileService,
      NextTargetService nextTargetService,
      SessionService sessionService,
      ProgressService progressService,
      CurrentUser currentUser,
      ObjectMapper objectMapper
  ) {
    this.auditRepository = auditRepository;
    this.templateService = templateService;
    this.exerciseCatalogService = exerciseCatalogService;
    this.profileService = profileService;
    this.nextTargetService = nextTargetService;
    this.sessionService = sessionService;
    this.progressService = progressService;
    this.currentUser = currentUser;
    this.objectMapper = objectMapper;
  }

  @Transactional(readOnly = true)
  public SyncBootstrapDto bootstrap() {
    return new SyncBootstrapDto(
        cursor(),
        templateService.listTemplates(),
        exerciseCatalogService.list(null, null, null, null),
        profileService.currentProfile(),
        nullable(() -> nextTargetService.latest(null)),
        nullable(sessionService::getActiveSession),
        sessionService.getSessionHistory(PageRequest.of(0, 20)).content(),
        progressService.overview()
    );
  }

  @Transactional(readOnly = true)
  public SyncBootstrapDto changes(String since) {
    return bootstrap();
  }

  @Transactional
  public SyncBatchResultDto apply(SyncBatchRequestDto request) {
    var userId = currentUser.id();
    var idMap = new HashMap<String, String>();
    if (request.idMap() != null) {
      idMap.putAll(request.idMap());
    }
    var results = new ArrayList<SyncMutationResultDto>();
    var mappings = new ArrayList<SyncEntityMappingDto>();
    var conflicts = new ArrayList<SyncConflictDto>();

    for (var mutation : request.mutations()) {
      var duplicate = auditRepository.findByUserIdAndClientMutationId(userId, mutation.clientMutationId());
      if (duplicate.isPresent()) {
        results.add(resultFromAudit(duplicate.get(), SyncMutationStatus.DUPLICATE));
        continue;
      }

      var audit = new SyncMutationAudit(userId, mutation.clientMutationId(), mutation.operation());
      try {
        var applied = applyMutation(mutation, idMap);
        var responseJson = toJson(applied.response());
        audit.mark(SyncMutationStatus.APPLIED, applied.serverEntityId(), responseJson, null);
        auditRepository.save(audit);
        results.add(new SyncMutationResultDto(
            mutation.clientMutationId(),
            mutation.operation(),
            SyncMutationStatus.APPLIED,
            applied.serverEntityId(),
            objectMapper.valueToTree(applied.response()),
            null
        ));
        if (applied.mapping() != null) {
          idMap.put(applied.mapping().localId(), applied.mapping().serverId());
          mappings.add(applied.mapping());
        }
      } catch (ConflictException | NotFoundException exception) {
        audit.mark(SyncMutationStatus.CONFLICT, null, null, exception.getMessage());
        auditRepository.save(audit);
        conflicts.add(new SyncConflictDto(mutation.clientMutationId(), mutation.operation(), exception.getMessage()));
        results.add(new SyncMutationResultDto(mutation.clientMutationId(), mutation.operation(), SyncMutationStatus.CONFLICT, null, null, exception.getMessage()));
        break;
      } catch (RuntimeException exception) {
        audit.mark(SyncMutationStatus.FAILED, null, null, exception.getMessage());
        auditRepository.save(audit);
        results.add(new SyncMutationResultDto(mutation.clientMutationId(), mutation.operation(), SyncMutationStatus.FAILED, null, null, exception.getMessage()));
        break;
      }
    }

    return new SyncBatchResultDto(cursor(), results, mappings, conflicts);
  }

  private AppliedMutation applyMutation(SyncMutationDto mutation, Map<String, String> idMap) {
    var body = mutableBody(mutation);
    body.putIfAbsent("clientRequestId", mutation.clientMutationId());
    return switch (mutation.operation()) {
      case START_SESSION -> {
        var response = sessionService.startSession(objectMapper.convertValue(body, StartSessionRequest.class));
        var mapping = mutation.localEntityId() == null ? null : new SyncEntityMappingDto(mutation.localEntityId(), response.id().toString(), "session");
        yield new AppliedMutation(response.id().toString(), response, mapping);
      }
      case LOG_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var response = sessionService.logSet(sessionId, objectMapper.convertValue(body, LogSetRequest.class));
        var mapping = mutation.localEntityId() == null ? null : new SyncEntityMappingDto(mutation.localEntityId(), response.id().toString(), "setLog");
        yield new AppliedMutation(response.id().toString(), response, mapping);
      }
      case UPDATE_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var setLogId = UUID.fromString(requiredString(body, "setLogId"));
        body.remove("setLogId");
        var response = sessionService.updateSetLog(sessionId, setLogId, objectMapper.convertValue(body, UpdateSetLogRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case COMPLETE_SESSION -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var response = sessionService.completeSession(sessionId, objectMapper.convertValue(body, CompleteSessionRequest.class));
        yield new AppliedMutation(response.sessionId().toString(), response, null);
      }
      case CREATE_TEMPLATE -> {
        var response = templateService.createTemplate(objectMapper.convertValue(body, UpsertTemplateRequest.class));
        var mapping = mutation.localEntityId() == null ? null : new SyncEntityMappingDto(mutation.localEntityId(), response.id(), "template");
        yield new AppliedMutation(response.id(), response, mapping);
      }
      case UPDATE_TRAINING_PROFILE -> {
        var response = profileService.update(objectMapper.convertValue(body, UpdateTrainingProfileRequest.class));
        yield new AppliedMutation("training-profile", response, null);
      }
    };
  }

  private Map<String, Object> mutableBody(SyncMutationDto mutation) {
    return mutation.body() == null ? new HashMap<>() : new HashMap<>(mutation.body());
  }

  private UUID resolveUuid(String serverId, String localId, Map<String, String> idMap) {
    var resolved = serverId;
    if ((resolved == null || resolved.isBlank()) && localId != null) {
      resolved = idMap.getOrDefault(localId, localId);
    }
    if (resolved == null || resolved.isBlank()) {
      throw new ConflictException("Missing server id for offline mutation");
    }
    return UUID.fromString(resolved);
  }

  private String requiredString(Map<String, Object> body, String key) {
    var value = body.get(key);
    if (value == null || String.valueOf(value).isBlank()) {
      throw new ConflictException("Missing " + key + " for offline mutation");
    }
    return String.valueOf(value);
  }

  private SyncMutationResultDto resultFromAudit(SyncMutationAudit audit, SyncMutationStatus status) {
    return new SyncMutationResultDto(
        audit.getClientMutationId(),
        audit.getOperation(),
        status,
        audit.getServerEntityId(),
        readJson(audit.getResponseJson()),
        audit.getError()
    );
  }

  private String toJson(Object value) {
    try {
      return objectMapper.writeValueAsString(value);
    } catch (JsonProcessingException exception) {
      return "{}";
    }
  }

  private JsonNode readJson(String value) {
    if (value == null || value.isBlank()) {
      return null;
    }
    try {
      return objectMapper.readTree(value);
    } catch (JsonProcessingException exception) {
      return null;
    }
  }

  private String cursor() {
    return Instant.now().toString();
  }

  private <T> T nullable(SupplierWithRuntimeException<T> supplier) {
    try {
      return supplier.get();
    } catch (NotFoundException | ConflictException exception) {
      return null;
    }
  }

  private record AppliedMutation(String serverEntityId, Object response, SyncEntityMappingDto mapping) {
  }

  @FunctionalInterface
  private interface SupplierWithRuntimeException<T> {
    T get();
  }
}
