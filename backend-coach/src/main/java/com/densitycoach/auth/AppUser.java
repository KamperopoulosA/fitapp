package com.densitycoach.auth;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_user")
public class AppUser {
  @Id
  @GeneratedValue
  private UUID id;
  private String email;
  private String passwordHash;
  private String displayName;
  @Enumerated(EnumType.STRING)
  private UserRole role;
  private boolean enabled = true;
  private Instant createdAt = Instant.now();
  private Instant deletedAt;
  private UUID deletedByUserId;

  protected AppUser() {
  }

  public AppUser(String email, String passwordHash, String displayName, UserRole role) {
    this.email = email.toLowerCase();
    this.passwordHash = passwordHash;
    this.displayName = displayName;
    this.role = role;
  }

  public UUID getId() {
    return id;
  }

  public String getEmail() {
    return email;
  }

  public String getPasswordHash() {
    return passwordHash;
  }

  public String getDisplayName() {
    return displayName;
  }

  public UserRole getRole() {
    return role;
  }

  public boolean isEnabled() {
    return enabled;
  }

  public Instant getCreatedAt() {
    return createdAt;
  }

  public Instant getDeletedAt() {
    return deletedAt;
  }

  public UUID getDeletedByUserId() {
    return deletedByUserId;
  }

  public boolean isDeleted() {
    return deletedAt != null;
  }

  public void updateProfile(String email, String displayName) {
    this.email = email.toLowerCase();
    this.displayName = displayName;
  }

  public void updateRole(UserRole role) {
    this.role = role;
  }

  public void setEnabled(boolean enabled) {
    this.enabled = enabled;
  }

  public void updatePassword(String passwordHash) {
    this.passwordHash = passwordHash;
  }

  public void softDelete(UUID deletedByUserId) {
    this.enabled = false;
    this.deletedAt = Instant.now();
    this.deletedByUserId = deletedByUserId;
  }
}
