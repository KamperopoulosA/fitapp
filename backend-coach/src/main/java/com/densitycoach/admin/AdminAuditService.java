package com.densitycoach.admin;

import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminAuditService {
  private final AdminAuditLogRepository repository;

  public AdminAuditService(AdminAuditLogRepository repository) {
    this.repository = repository;
  }

  @Transactional
  public void record(
      UUID actorUserId,
      UUID targetUserId,
      AdminAuditAction action,
      String beforeValue,
      String afterValue
  ) {
    repository.save(new AdminAuditLog(actorUserId, targetUserId, action, beforeValue, afterValue));
  }

  @Transactional(readOnly = true)
  public List<AdminAuditLogDto> latest() {
    return repository.findTop50ByOrderByCreatedAtDesc().stream()
        .map(AdminAuditLogDto::from)
        .toList();
  }
}
