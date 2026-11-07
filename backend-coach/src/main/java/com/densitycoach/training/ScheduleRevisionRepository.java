package com.densitycoach.training;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ScheduleRevisionRepository extends JpaRepository<ScheduleRevision, UUID> {
  List<ScheduleRevision> findAllByUserIdOrderByCreatedAtAsc(UUID userId);
}
