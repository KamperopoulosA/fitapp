package com.densitycoach.sync;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SyncMutationAuditRepository extends JpaRepository<SyncMutationAudit, UUID> {
  Optional<SyncMutationAudit> findByUserIdAndClientMutationId(UUID userId, String clientMutationId);
}
