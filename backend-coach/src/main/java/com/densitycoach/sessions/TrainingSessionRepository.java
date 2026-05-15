package com.densitycoach.sessions;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TrainingSessionRepository extends JpaRepository<TrainingSession, UUID> {
  Optional<TrainingSession> findFirstByStatusOrderByStartedAtDesc(SessionStatus status);
  Optional<TrainingSession> findFirstByUserIdAndStatusOrderByStartedAtDesc(UUID userId, SessionStatus status);
  Optional<TrainingSession> findByClientRequestId(String clientRequestId);
  Optional<TrainingSession> findByUserIdAndClientRequestId(UUID userId, String clientRequestId);

  Page<TrainingSession> findAllByStatusOrderByStartedAtDesc(SessionStatus status, Pageable pageable);
  Page<TrainingSession> findAllByUserIdAndStatusOrderByStartedAtDesc(UUID userId, SessionStatus status, Pageable pageable);
  long countByStatus(SessionStatus status);
  long countByUserId(UUID userId);

  @Query("""
      select distinct session from TrainingSession session
        join session.plannedSets plannedSet
       where session.userId = :userId
         and session.status = :status
         and plannedSet.exerciseId = :exerciseId
         and (:excludeSessionId is null or session.id <> :excludeSessionId)
       order by session.completedAt desc
      """)
  Page<TrainingSession> findRecentByUserIdAndStatusAndExerciseId(
      @Param("userId") UUID userId,
      @Param("status") SessionStatus status,
      @Param("exerciseId") String exerciseId,
      @Param("excludeSessionId") UUID excludeSessionId,
      Pageable pageable
  );
}
