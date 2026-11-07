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
import java.util.List;
import java.util.UUID;
import jakarta.validation.Validator;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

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
  private final TransactionTemplate mutationTransaction;
  private final Validator validator;
  private final com.densitycoach.training.TrainingWorkspaceService workspace;
  private final com.densitycoach.exercises.CustomExerciseService customExercises;
  private final com.densitycoach.auth.AppUserRepository users;

  public SyncService(
      SyncMutationAuditRepository auditRepository,
      WorkoutTemplateService templateService,
      ExerciseCatalogService exerciseCatalogService,
      TrainingProfileService profileService,
      NextTargetService nextTargetService,
      SessionService sessionService,
      ProgressService progressService,
      CurrentUser currentUser,
      ObjectMapper objectMapper,
      PlatformTransactionManager transactionManager,
      Validator validator,
      com.densitycoach.training.TrainingWorkspaceService workspace,
      com.densitycoach.exercises.CustomExerciseService customExercises,
      com.densitycoach.auth.AppUserRepository users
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
    this.validator = validator;
    this.workspace = workspace;
    this.customExercises = customExercises;
    this.users = users;
    this.mutationTransaction = new TransactionTemplate(transactionManager);
    this.mutationTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
  }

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

  public SyncBootstrapDto changes(String since) {
    return bootstrap();
  }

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
      try {
        if (mutation.ownerUserId() != null && !userId.equals(mutation.ownerUserId())) {
          throw new ConflictException("Mutation belongs to another account");
        }
        if (mutation.schemaVersion() != null && mutation.schemaVersion() > 3) {
          throw new ConflictException("This mutation requires a newer server");
        }
        var result = mutationTransaction.execute(status -> {
          // Serialize one account's replay across devices before checking its receipt.
          users.lockForSync(userId);
          if (mutation.dependsOn() != null) for (var dependency : mutation.dependsOn()) {
            if (auditRepository.findByUserIdAndClientMutationId(userId, dependency).filter(a -> a.getStatus() == SyncMutationStatus.APPLIED).isEmpty()) throw new ConflictException("Missing successful dependency: " + dependency);
          }
          var previous = auditRepository.findByUserIdAndClientMutationId(userId, mutation.clientMutationId());
          if (previous.isPresent() && previous.get().getOperation() != mutation.operation()) {
            throw new ConflictException("Mutation id was already used for another operation");
          }
          if (previous.isPresent() && previous.get().getStatus() == SyncMutationStatus.APPLIED) {
            return resultFromAudit(previous.get(), SyncMutationStatus.DUPLICATE);
          }
          var applied = applyMutation(mutation, idMap);
          var audit = previous.orElseGet(() -> new SyncMutationAudit(userId, mutation.clientMutationId(), mutation.operation()));
          audit.mark(SyncMutationStatus.APPLIED, applied.serverEntityId(), toJson(applied.response()), null);
          auditRepository.saveAndFlush(audit);
          return resultFromAudit(audit, SyncMutationStatus.APPLIED);
        });
        results.add(result);
        // Reconstruct mappings from the receipt on both first apply and lost-response retry.
        for (var mapping : mappingsFor(mutation, result)) {
          idMap.put(mapping.localId(), mapping.serverId());
          mappings.add(mapping);
        }
      } catch (ConflictException | NotFoundException exception) {
        recordFailure(userId, mutation, SyncMutationStatus.CONFLICT, exception);
        conflicts.add(new SyncConflictDto(mutation.clientMutationId(), mutation.operation(), exception.getMessage()));
        results.add(new SyncMutationResultDto(mutation.clientMutationId(), mutation.operation(), SyncMutationStatus.CONFLICT, null, null, exception.getMessage()));
        break;
      } catch (RuntimeException exception) {
        recordFailure(userId, mutation, SyncMutationStatus.FAILED, exception);
        results.add(new SyncMutationResultDto(mutation.clientMutationId(), mutation.operation(), SyncMutationStatus.FAILED, null, null, exception.getMessage()));
        break;
      }
    }

    return new SyncBatchResultDto(cursor(), results, mappings, conflicts);
  }

  private void recordFailure(UUID userId, SyncMutationDto mutation, SyncMutationStatus status, RuntimeException error) {
    mutationTransaction.executeWithoutResult(tx -> {
      users.lockForSync(userId);
      var audit = auditRepository.findByUserIdAndClientMutationId(userId, mutation.clientMutationId())
          .orElseGet(() -> new SyncMutationAudit(userId, mutation.clientMutationId(), mutation.operation()));
      // A concurrent request may already have committed the successful receipt.
      if (audit.getStatus() == SyncMutationStatus.APPLIED) return;
      audit.mark(status, null, null, error.getMessage());
      auditRepository.save(audit);
    });
  }

  private List<SyncEntityMappingDto> mappingsFor(SyncMutationDto mutation, SyncMutationResultDto result) {
    var mappings = new ArrayList<SyncEntityMappingDto>();
    if (mutation.localEntityId() != null && (mutation.operation() == SyncMutationOperation.START_SESSION || mutation.operation() == SyncMutationOperation.CREATE_TEMPLATE)) {
      mappings.add(new SyncEntityMappingDto(mutation.localEntityId(), result.serverEntityId(), mutation.operation() == SyncMutationOperation.START_SESSION ? "session" : "template"));
    }
    if (mutation.operation() == SyncMutationOperation.LOG_SET) {
      mappings.add(new SyncEntityMappingDto(mutation.clientMutationId(), result.serverEntityId(), "setLog"));
    }
    if ((mutation.operation() == SyncMutationOperation.CREATE_TEMPLATE || mutation.operation() == SyncMutationOperation.UPDATE_TEMPLATE) && mutation.body() != null
        && mutation.body().get("localExerciseIds") instanceof List<?> localIds && result.response() != null) {
      var blocks = result.response().path("blocks");
      for (int i = 0; i < Math.min(localIds.size(), blocks.size()); i++) {
        mappings.add(new SyncEntityMappingDto(String.valueOf(localIds.get(i)), blocks.get(i).path("id").asText(), "exercise"));
      }
    }
    return mappings;
  }

  private AppliedMutation applyMutation(SyncMutationDto mutation, Map<String, String> idMap) {
    var body = mutableBody(mutation);
    body.putIfAbsent("clientRequestId", mutation.clientMutationId());
    return switch (mutation.operation()) {
      case CREATE_EXERCISE, UPDATE_EXERCISE -> {
        body.remove("clientRequestId");
        var request = validated(body, com.densitycoach.exercises.CustomExerciseRequest.class);
        var response = mutation.operation() == SyncMutationOperation.CREATE_EXERCISE ? customExercises.create(request) : customExercises.update(request.id(), request);
        yield new AppliedMutation(response.id(), response, null);
      }
      case START_SESSION -> {
        if (mutation.createdAt() != null) body.putIfAbsent("startedAt", mutation.createdAt());
        var templateId = requiredString(body, "templateId");
        body.put("templateId", idMap.getOrDefault(templateId, templateId));
        if (body.get("prescriptionOverrides") instanceof Map<?, ?> overrides) {
          var mapped = new HashMap<String, Object>();
          overrides.forEach((key, value) -> mapped.put(idMap.getOrDefault(String.valueOf(key), String.valueOf(key)), value));
          body.put("prescriptionOverrides", mapped);
        }
        var response = sessionService.startSession(validated(body, StartSessionRequest.class));
        var mapping = mutation.localEntityId() == null ? null : new SyncEntityMappingDto(mutation.localEntityId(), response.id().toString(), "session");
        yield new AppliedMutation(response.id().toString(), response, mapping);
      }
      case LOG_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var blockId = requiredString(body, "blockId");
        body.put("blockId", idMap.getOrDefault(blockId, blockId));
        var response = sessionService.logSet(sessionId, validated(body, LogSetRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case APPEND_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var blockId = requiredString(body, "blockId");
        body.put("blockId", idMap.getOrDefault(blockId, blockId));
        var response = sessionService.appendSet(sessionId, validated(body, com.densitycoach.sessions.AppendSetRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case UNDO_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var blockId = requiredString(body, "blockId");
        body.put("blockId", idMap.getOrDefault(blockId, blockId));
        var response = sessionService.undoSet(sessionId, validated(body, com.densitycoach.sessions.UndoSetRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case SUBSTITUTE_EXERCISE -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var blockId = requiredString(body, "blockId"); body.put("blockId", idMap.getOrDefault(blockId, blockId));
        var response = sessionService.substituteExercise(sessionId, validated(body, com.densitycoach.sessions.SubstituteExerciseRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case UPDATE_SET -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var localSetId = requiredString(body, "setLogId");
        var setLogId = UUID.fromString(idMap.getOrDefault(localSetId, localSetId));
        body.remove("setLogId");
        body.remove("blockId");
        body.remove("setNumber");
        var response = sessionService.updateSetLog(sessionId, setLogId, validated(body, UpdateSetLogRequest.class));
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case COMPLETE_SESSION -> {
        if (mutation.createdAt() != null) body.putIfAbsent("completedAt", mutation.createdAt());
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var response = sessionService.completeSession(sessionId, validated(body, CompleteSessionRequest.class));
        yield new AppliedMutation(response.sessionId().toString(), response, null);
      }
      case CANCEL_SESSION -> {
        var sessionId = resolveUuid(mutation.entityId(), mutation.localEntityId(), idMap);
        var response = sessionService.cancelSession(sessionId);
        yield new AppliedMutation(response.id().toString(), response, null);
      }
      case CREATE_TEMPLATE -> {
        body.remove("clientRequestId");
        body.remove("localExerciseIds");
        var response = templateService.createTemplate(validated(body, UpsertTemplateRequest.class));
        var mapping = mutation.localEntityId() == null ? null : new SyncEntityMappingDto(mutation.localEntityId(), response.id(), "template");
        yield new AppliedMutation(response.id(), response, mapping);
      }
      case UPDATE_TEMPLATE -> {
        body.remove("clientRequestId");
        body.remove("localExerciseIds");
        var id = mutation.entityId() == null ? mutation.localEntityId() : mutation.entityId();
        var response = templateService.updateTemplate(idMap.getOrDefault(id, id), validated(body, UpsertTemplateRequest.class));
        yield new AppliedMutation(response.id(), response, null);
      }
      case UPDATE_TRAINING_PROFILE -> {
        body.remove("clientRequestId");
        var response = profileService.update(validated(body, UpdateTrainingProfileRequest.class));
        yield new AppliedMutation("training-profile", response, null);
      }
      case UPDATE_SETTINGS -> {
        body.remove("clientRequestId");
        if (body.containsKey("weeklyPattern") && mutation.createdAt() != null && !body.containsKey("weeklyEffectiveFrom")) body.put("weeklyEffectiveFrom", mutation.createdAt().atZone(java.time.ZoneId.of(String.valueOf(body.get("timezone")))).toLocalDate());
        for (var collection : List.of("schedule", "weeklyPattern", "scheduleExceptions")) if (body.get(collection) instanceof List<?> entries) {
          body.put(collection, entries.stream().map(entry -> {
            var mapped = objectMapper.convertValue(entry, new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() { });
            if (mapped.get("templateId") != null) {
              var template = String.valueOf(mapped.get("templateId")); mapped.put("templateId", idMap.getOrDefault(template, template));
            }
            return mapped;
          }).toList());
        }
        var response = workspace.update(validated(body, com.densitycoach.training.TrainingSettingsDto.class));
        yield new AppliedMutation("training-settings", response, null);
      }
    };
  }

  private <T> T validated(Map<String, Object> body, Class<T> type) {
    var value = objectMapper.convertValue(body, type);
    var violations = validator.validate(value);
    if (!violations.isEmpty()) {
      throw new com.densitycoach.common.errors.ValidationException(violations.iterator().next().getMessage());
    }
    return value;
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
    resolved = idMap.getOrDefault(resolved, resolved);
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
      throw new IllegalStateException("Cannot serialize mutation receipt", exception);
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
