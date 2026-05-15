package com.densitycoach.admin;

import java.time.Instant;
import java.util.UUID;

public record AdminAuditLogDto(
    UUID id,
    UUID actorUserId,
    UUID targetUserId,
    AdminAuditAction action,
    String beforeValue,
    String afterValue,
    Instant createdAt
) {
  public static AdminAuditLogDto from(AdminAuditLog log) {
    return new AdminAuditLogDto(
        log.getId(),
        log.getActorUserId(),
        log.getTargetUserId(),
        log.getAction(),
        log.getBeforeValue(),
        log.getAfterValue(),
        log.getCreatedAt()
    );
  }
}
