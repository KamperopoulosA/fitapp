package com.densitycoach.profile;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TrainingProfileRepository extends JpaRepository<TrainingProfile, UUID> {
  Optional<TrainingProfile> findByUserId(UUID userId);
}
