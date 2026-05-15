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

  public WorkoutTemplateService(WorkoutTemplateRepository repository) {
    this.repository = repository;
  }

  @Transactional(readOnly = true)
  public List<TemplateDto> listTemplates() {
    return repository.findAllByEnabledTrueOrderByDisplayOrderAsc().stream().map(TemplateDto::from).toList();
  }

  @Transactional(readOnly = true)
  public TemplateDto getTemplate(String templateId) {
    return TemplateDto.from(getTemplateEntity(templateId));
  }

  @Transactional(readOnly = true)
  public WorkoutTemplate getTemplateEntity(String templateId) {
    return repository.findById(templateId)
        .filter(WorkoutTemplate::isEnabled)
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
    template.setProgressionMode(valueOrDefault(request.progressionMode()));
    toExercises(request).forEach(template::addExercise);
    return TemplateDto.from(repository.save(template));
  }

  @Transactional
  public TemplateDto updateTemplate(String templateId, UpsertTemplateRequest request) {
    var template = getTemplateEntity(templateId);
    ensureCustom(template);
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
    template.replaceExercises(toExercises(request));
    return TemplateDto.from(repository.save(template));
  }

  @Transactional
  public void disableTemplate(String templateId) {
    var template = getTemplateEntity(templateId);
    ensureCustom(template);
    template.disable();
  }

  private List<TemplateExercise> toExercises(UpsertTemplateRequest request) {
    var exercises = new ArrayList<TemplateExercise>();
    for (var index = 0; index < request.exercises().size(); index++) {
      var exercise = request.exercises().get(index);
      exercises.add(new TemplateExercise(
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
      ));
    }
    return exercises;
  }

  private void ensureCustom(WorkoutTemplate template) {
    if (!template.isCustomTemplate()) {
      throw new ValidationException("Seeded templates are immutable in the MVP");
    }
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
