package com.densitycoach.admin;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "admin_audit_log")
public class AdminAuditLog {
  @Id
  @GeneratedValue
  private UUID id;
  private UUID actorUserId;
  private UUID targetUserId;
  @Enumerated(EnumType.STRING)
  private AdminAuditAction action;
  private String beforeValue;
  private String afterValue;
  private Instant createdAt = Instant.now();

  protected AdminAuditLog() {
  }

  public AdminAuditLog(
      UUID actorUserId,
      UUID targetUserId,
      AdminAuditAction action,
      String beforeValue,
      String afterValue
  ) {
    this.actorUserId = actorUserId;
    this.targetUserId = targetUserId;
    this.action = action;
    this.beforeValue = beforeValue;
    this.afterValue = afterValue;
  }

  public UUID getId() {
    return id;
  }

  public UUID getActorUserId() {
    return actorUserId;
  }

  public UUID getTargetUserId() {
    return targetUserId;
  }

  public AdminAuditAction getAction() {
    return action;
  }

  public String getBeforeValue() {
    return beforeValue;
  }

  public String getAfterValue() {
    return afterValue;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }
}
