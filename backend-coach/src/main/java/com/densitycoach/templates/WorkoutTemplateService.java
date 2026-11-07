package com.densitycoach.templates;

import com.densitycoach.common.errors.NotFoundException;
import com.densitycoach.common.errors.ValidationException;
import com.densitycoach.progression.ProgressionProfile;
import com.densitycoach.progression.ProgressionMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkoutTemplateService {
  private final WorkoutTemplateRepository repository;
  private final com.densitycoach.auth.CurrentUser currentUser;
  private final RoutineRevisionRepository revisions;
  private final com.fasterxml.jackson.databind.ObjectMapper json;

  public WorkoutTemplateService(WorkoutTemplateRepository repository, com.densitycoach.auth.CurrentUser currentUser,
      RoutineRevisionRepository revisions, com.fasterxml.jackson.databind.ObjectMapper json) {
    this.repository = repository;
    this.currentUser = currentUser;
    this.revisions = revisions; this.json = json;
  }

  @Transactional(readOnly = true)
  public List<TemplateDto> listTemplates() {
    return repository.findAllByEnabledTrueOrderByDisplayOrderAsc().stream()
        .filter(this::visible).map(TemplateDto::from).toList();
  }

  @Transactional(readOnly = true)
  public TemplateDto getTemplate(String templateId) {
    return TemplateDto.from(getTemplateEntity(templateId));
  }

  @Transactional(readOnly = true)
  public WorkoutTemplate getTemplateEntity(String templateId) {
    return repository.findById(templateId)
        .filter(WorkoutTemplate::isEnabled)
        .filter(this::visible)
        .orElseThrow(() -> new NotFoundException("Template not found: " + templateId));
  }

  @Transactional
  public TemplateDto createTemplate(UpsertTemplateRequest request) {
    var template = new WorkoutTemplate(
        "custom-" + slug(request.name()) + "-" + UUID.randomUUID().toString().substring(0, 8),
        request.name(),
        request.category(),
        request.focus(),
        request.intervalType(),
        request.estimatedDurationMinutes(),
        request.workSeconds(),
        request.restSeconds(),
        repository.findAll().size() + 1
    );
    template.markCustom();
    template.setOwnerId(currentUser.id());
    template.setWorkoutMode(request.workoutMode() == null ? com.densitycoach.training.WorkoutMode.TIMED : request.workoutMode());
    template.setProgressionMode(valueOrDefault(request.progressionMode()));
    toExercises(request, template.getWorkoutMode()).forEach(template::addExercise);
    return saveRevision(template, request.routineRevisionId());
  }

  @Transactional
  public TemplateDto updateTemplate(String templateId, UpsertTemplateRequest request) {
    var template = getTemplateEntity(templateId);
    ensureCustom(template);
    if (request.expectedVersion() != null && request.expectedVersion() != template.getVersion())
      throw new com.densitycoach.common.errors.ConflictException("Routine changed on another device. Save your local draft as a copy.");
    if (request.workoutMode() != null) template.setWorkoutMode(request.workoutMode());
    template.updateDetails(
        request.name(),
        request.category(),
        request.focus(),
        request.intervalType(),
        request.estimatedDurationMinutes(),
        request.workSeconds(),
        request.restSeconds(),
        valueOrDefault(request.progressionMode()),
        request.sessionIntent()
    );
    template.replaceExercises(toExercises(request, template.getWorkoutMode()));
    return saveRevision(template, request.routineRevisionId());
  }

  @Transactional
  public void disableTemplate(String templateId) {
    var template = getTemplateEntity(templateId);
    ensureCustom(template);
    template.disable();
  }

  private List<TemplateExercise> toExercises(UpsertTemplateRequest request, com.densitycoach.training.WorkoutMode mode) {
    var exercises = new ArrayList<TemplateExercise>();
    for (var index = 0; index < request.exercises().size(); index++) {
      var exercise = request.exercises().get(index);
      var entity = new TemplateExercise(
          exercise.name(),
          index + 1,
          exercise.sets(),
          exercise.targetValue(),
          exercise.targetUnit(),
          exercise.intervalLabel() == null || exercise.intervalLabel().isBlank() ? request.intervalType().name() : exercise.intervalLabel(),
          exercise.progressionProfile() == null ? ProgressionProfile.GENERAL : exercise.progressionProfile(),
          exercise.exerciseFamily(),
          exercise.variationName(),
          exercise.variationRank(),
          exercise.defaultLoadKg(),
          exercise.benchmarkEligible()
      );
      var prescription = exercise.prescription();
      if (prescription != null && prescription.exerciseIdentity().startsWith("custom:")
          && !prescription.exerciseIdentity().startsWith("custom:" + currentUser.id() + ":")) {
        throw new ValidationException("Custom exercise belongs to another account");
      }
      if (mode == com.densitycoach.training.WorkoutMode.STRENGTH && prescription == null) {
        throw new ValidationException("Strength exercises require a prescription");
      }
      if (prescription != null && (prescription.targetKind() == com.densitycoach.training.SetPrescription.TargetKind.DURATION)
          != (exercise.targetUnit() == TargetUnit.SECONDS)) throw new ValidationException("Prescription measurement must match target unit");
      if (prescription != null && prescription.setRole() != com.densitycoach.training.SetPrescription.SetRole.WORKING)
        throw new ValidationException("Routine prescription must describe working sets; configure warm-ups separately");
      entity.setPrescription(prescription);
      entity.setWarmupSets(exercise.warmupSets());
      entity.setEntryId(exercise.entryId() == null ? UUID.randomUUID().toString() : exercise.entryId());
      if (entity.getEntryId().isBlank() || entity.getEntryId().length() > 120 || exercises.stream().anyMatch(e -> e.getEntryId().equals(entity.getEntryId()))) throw new ValidationException("Exercise entries need distinct stable IDs");
      var plans = exercise.setPlans() == null ? List.<com.densitycoach.training.SetPlan>of() : exercise.setPlans();
      if (!plans.isEmpty()) {
        if (prescription == null || plans.size() > 40 || plans.stream().noneMatch(p -> p.prescription().setRole() == com.densitycoach.training.SetPrescription.SetRole.WORKING)) throw new ValidationException("Set plans require at least one working set");
        var keys = new java.util.HashSet<String>();
        for (var p : plans) if (!keys.add(p.setKey()) || !p.prescription().comparisonKey().equals(prescription.comparisonKey())) throw new ValidationException("Set plans must preserve exercise identity and use unique keys");
      }
      entity.setSetPlans(plans);
      if (exercise.groupId() != null && (exercise.groupId().length() > 120 || exercise.groupRestSeconds() == null)) throw new ValidationException("Superset requires a rest target");
      entity.setGroup(exercise.groupId(), exercise.groupRestSeconds());
      exercises.add(entity);
    }
    var groups = exercises.stream().filter(e -> e.getGroupId() != null).collect(java.util.stream.Collectors.groupingBy(TemplateExercise::getGroupId));
    groups.values().forEach(group -> {
      if (group.size() != 2 || !java.util.Objects.equals(group.get(0).getGroupRestSeconds(), group.get(1).getGroupRestSeconds())) throw new ValidationException("A superset needs two exercises with the same group rest");
    });
    return exercises;
  }

  private TemplateDto saveRevision(WorkoutTemplate template, String requestedId) {
    var id = requestedId == null ? UUID.randomUUID().toString() : requestedId;
    if (id.isBlank() || id.length() > 80 || revisions.existsById(id)) throw new com.densitycoach.common.errors.ConflictException("Routine revision ID is already used or invalid");
    template.setRoutineRevisionId(id);
    var result = TemplateDto.from(repository.saveAndFlush(template));
    try { revisions.save(new RoutineRevision(id, template.getId(), template.getOwnerId(), json.writeValueAsString(result))); }
    catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException("Cannot preserve routine revision", e); }
    return result;
  }

  public TemplateDto snapshotFor(WorkoutTemplate template, String revisionId) {
    if (revisionId == null) return TemplateDto.from(template);
    var revision = revisions.findById(revisionId).filter(r -> r.getTemplateId().equals(template.getId()))
        .filter(r -> r.getOwnerId() == null && !template.isCustomTemplate() || currentUser.id().equals(r.getOwnerId()))
        .orElseThrow(() -> new NotFoundException("Routine revision not found for this account"));
    try { return json.readValue(revision.getSnapshotJson(), TemplateDto.class); }
    catch (com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalStateException("Cannot restore routine revision", e); }
  }

  private void ensureCustom(WorkoutTemplate template) {
    if (!template.isCustomTemplate()) {
      throw new ValidationException("Seeded templates are immutable in the MVP");
    }
    if (!currentUser.id().equals(template.getOwnerId())) {
      throw new ValidationException("Only the routine owner can modify it");
    }
  }

  private boolean visible(WorkoutTemplate template) {
    return !template.isCustomTemplate() || currentUser.id().equals(template.getOwnerId());
  }

  private String slug(String value) {
    return value.toLowerCase(Locale.ROOT)
        .replaceAll("[^a-z0-9]+", "-")
        .replaceAll("(^-|-$)", "");
  }

  private ProgressionMode valueOrDefault(ProgressionMode mode) {
    return mode == null ? ProgressionMode.VOLUME_FIRST : mode;
  }
}
