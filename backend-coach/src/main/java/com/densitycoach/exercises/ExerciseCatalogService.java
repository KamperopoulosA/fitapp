package com.densitycoach.exercises;

import com.densitycoach.common.errors.NotFoundException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExerciseCatalogService {
  private final ExerciseCatalogRepository repository;
  private final com.densitycoach.auth.CurrentUser user;

  public ExerciseCatalogService(ExerciseCatalogRepository repository, com.densitycoach.auth.CurrentUser user) {
    this.repository = repository;
    this.user = user;
  }

  @Transactional(readOnly = true)
  public List<ExerciseDto> list(String movementFamily, ExerciseModality modality, ExerciseDifficulty difficulty, String equipment) {
    return repository.findAllByOrderByMovementFamilyAscSkillProgressionOrderAscNameAsc().stream()
        .filter(item -> !item.isArchived() && visible(item))
        .filter(item -> matches(item.getMovementFamily(), movementFamily))
        .filter(item -> modality == null || item.getModality() == modality)
        .filter(item -> difficulty == null || item.getDifficulty() == difficulty)
        .filter(item -> matches(item.getEquipment(), equipment))
        .map(ExerciseDto::from)
        .toList();
  }

  @Transactional(readOnly = true)
  public ExerciseDto get(String id) {
    return repository.findById(id)
        .filter(this::visible)
        .map(ExerciseDto::from)
        .orElseThrow(() -> new NotFoundException("Exercise not found: " + id));
  }

  @Transactional(readOnly = true)
  public List<SkillTrackDto> skillTracks() {
    var grouped = new LinkedHashMap<String, List<ExerciseCatalogItem>>();
    repository.findAllBySkillTrackIdIsNotNullOrderBySkillTrackNameAscSkillProgressionOrderAsc().stream()
        .filter(item -> !item.isArchived() && visible(item))
        .filter(item -> item.getSkillTrackId() != null && !item.getSkillTrackId().isBlank())
        .forEach(item -> grouped.computeIfAbsent(item.getSkillTrackId(), ignored -> new java.util.ArrayList<>()).add(item));

    return grouped.entrySet().stream()
        .map(entry -> {
          var first = entry.getValue().get(0);
          return new SkillTrackDto(
              entry.getKey(),
              first.getSkillTrackName(),
              first.getMovementFamily(),
              entry.getValue().stream().map(ExerciseDto::from).toList()
          );
        })
        .toList();
  }

  private boolean matches(String actual, String expected) {
    if (expected == null || expected.isBlank()) {
      return true;
    }
    return actual != null && actual.toLowerCase(Locale.ROOT).contains(expected.toLowerCase(Locale.ROOT));
  }
  private boolean visible(ExerciseCatalogItem item) { return item.getOwnerId() == null || user.id().equals(item.getOwnerId()); }
}
