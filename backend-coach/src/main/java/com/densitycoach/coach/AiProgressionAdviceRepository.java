package com.densitycoach.coach;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiProgressionAdviceRepository extends JpaRepository<AiProgressionAdviceRecord, UUID> {
  Optional<AiProgressionAdviceRecord> findFirstByUserIdOrderByCreatedAtDesc(UUID userId);

  Optional<AiProgressionAdviceRecord> findFirstByUserIdAndSessionIdOrderByCreatedAtDesc(UUID userId, UUID sessionId);
}
