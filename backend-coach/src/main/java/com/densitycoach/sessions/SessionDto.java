package com.densitycoach.sessions;

import com.densitycoach.templates.IntervalType;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SessionDto(
    UUID id,
    String templateId,
    String templateName,
    SessionStatus status,
    IntervalType intervalType,
    Instant startedAt,
    Instant completedAt,
    List<PlannedSetDto> plannedSets,
    List<SetLogDto> setLogs
) {
  static SessionDto from(TrainingSession session) {
    return new SessionDto(
        session.getId(),
        session.getTemplateId(),
        session.getTemplateName(),
        session.getStatus(),
        session.getIntervalType(),
        session.getStartedAt(),
        session.getCompletedAt(),
        session.getPlannedSets().stream().map(PlannedSetDto::from).toList(),
        session.getSetLogs().stream().map(SetLogDto::from).toList()
    );
  }
}
