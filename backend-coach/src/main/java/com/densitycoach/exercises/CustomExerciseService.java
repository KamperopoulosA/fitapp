package com.densitycoach.exercises;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.common.errors.*;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CustomExerciseService {
  private final ExerciseCatalogRepository repository;
  private final CurrentUser user;
  public CustomExerciseService(ExerciseCatalogRepository repository, CurrentUser user) { this.repository = repository; this.user = user; }
  public List<ExerciseDto> list() { return repository.findAll().stream().filter(e -> user.id().equals(e.getOwnerId())).map(ExerciseDto::from).toList(); }
  @Transactional public ExerciseDto create(CustomExerciseRequest request) {
    if (!request.id().startsWith("custom:" + user.id() + ":")) throw new ValidationException("Custom exercise ID must belong to this account");
    if (repository.existsById(request.id())) throw new ConflictException("Exercise ID already exists");
    var item = ExerciseCatalogItem.gym(request.id(), request.name(), request.equipment(), request.muscles(), request.instructions());
    item.setOwnerId(user.id()); item.updateCustom(request);
    return ExerciseDto.from(repository.saveAndFlush(item));
  }
  @Transactional public ExerciseDto update(String id, CustomExerciseRequest request) {
    var item = repository.findById(id).filter(e -> user.id().equals(e.getOwnerId())).orElseThrow(() -> new NotFoundException("Custom exercise not found"));
    if (!id.equals(request.id())) throw new ValidationException("Exercise identity cannot change");
    if (request.expectedVersion() != null && request.expectedVersion() != item.getVersion()) throw new ConflictException("Exercise changed on another device");
    item.updateCustom(request); return ExerciseDto.from(repository.saveAndFlush(item));
  }
}
