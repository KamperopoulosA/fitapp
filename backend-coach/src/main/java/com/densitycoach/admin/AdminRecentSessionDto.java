package com.densitycoach.admin;

import com.densitycoach.sessions.TrainingSession;
import java.time.Instant;
import java.util.UUID;

public record AdminRecentSessionDto(
    UUID id,
    UUID userId,
    String templateName,
    String status,
    Instant startedAt,
    Instant completedAt
) {
  public static AdminRecentSessionDto from(TrainingSession session) {
    return new AdminRecentSessionDto(
        session.getId(),
        session.getUserId(),
        session.getTemplateName(),
        session.getStatus().name(),
        session.getStartedAt(),
        session.getCompletedAt()
    );
  }
}
