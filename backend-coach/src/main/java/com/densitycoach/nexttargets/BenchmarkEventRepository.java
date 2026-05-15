package com.densitycoach.nexttargets;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BenchmarkEventRepository extends JpaRepository<BenchmarkEvent, UUID> {
  boolean existsByUserIdAndMovementFamilyAndCooldownUntilAfter(UUID userId, String movementFamily, Instant moment);
}
