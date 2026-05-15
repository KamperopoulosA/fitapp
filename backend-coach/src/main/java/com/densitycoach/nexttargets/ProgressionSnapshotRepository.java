package com.densitycoach.nexttargets;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgressionSnapshotRepository extends JpaRepository<ProgressionSnapshot, UUID> {
  Optional<ProgressionSnapshot> findBySessionIdAndExerciseId(UUID sessionId, String exerciseId);

  List<ProgressionSnapshot> findAllBySessionId(UUID sessionId);
}
