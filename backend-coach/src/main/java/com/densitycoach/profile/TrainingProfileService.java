package com.densitycoach.profile;

import com.densitycoach.auth.CurrentUser;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrainingProfileService {
  private final TrainingProfileRepository repository;
  private final CurrentUser currentUser;

  public TrainingProfileService(TrainingProfileRepository repository, CurrentUser currentUser) {
    this.repository = repository;
    this.currentUser = currentUser;
  }

  @Transactional
  public TrainingProfileDto currentProfile() {
    return TrainingProfileDto.from(getOrCreate(currentUser.id()));
  }

  @Transactional
  public TrainingProfileDto update(UpdateTrainingProfileRequest request) {
    var profile = getOrCreate(currentUser.id());
    profile.update(
        request.goal(),
        request.experienceLevel(),
        request.trainingDaysPerWeek() == null ? profile.getTrainingDaysPerWeek() : request.trainingDaysPerWeek(),
        request.preferredSessionMinutes() == null ? profile.getPreferredSessionMinutes() : request.preferredSessionMinutes(),
        request.equipment() == null ? profile.getEquipment() : request.equipment().stream().filter(item -> item != null && !item.isBlank()).collect(Collectors.joining(",")),
        request.constraintNotes(),
        request.progressionAggressiveness()
    );
    return TrainingProfileDto.from(repository.save(profile));
  }

  @Transactional
  public TrainingProfile getOrCreate(java.util.UUID userId) {
    return repository.findByUserId(userId).orElseGet(() -> repository.save(new TrainingProfile(userId)));
  }
}
