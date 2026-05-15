package com.densitycoach.nexttargets;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NextTargetRepository extends JpaRepository<NextTarget, UUID> {
  Optional<NextTarget> findFirstByOrderByCreatedAtDesc();

  Optional<NextTarget> findFirstByUserIdOrderByCreatedAtDesc(UUID userId);

  Optional<NextTarget> findFirstByTemplateIdOrderByCreatedAtDesc(String templateId);

  Optional<NextTarget> findFirstByUserIdAndTemplateIdOrderByCreatedAtDesc(UUID userId, String templateId);

  Optional<NextTarget> findByGeneratedFromSessionId(UUID sessionId);

  Optional<NextTarget> findByUserIdAndGeneratedFromSessionId(UUID userId, UUID sessionId);
}
