package com.densitycoach.admin;

import com.densitycoach.auth.AppUser;
import com.densitycoach.auth.UserRole;
import java.time.Instant;
import java.util.UUID;

public record AdminUserRowDto(
    UUID id,
    String email,
    String displayName,
    UserRole role,
    boolean enabled,
    Instant createdAt,
    Instant deletedAt
) {
  public static AdminUserRowDto from(AppUser user) {
    return new AdminUserRowDto(
        user.getId(),
        user.getEmail(),
        user.getDisplayName(),
        user.getRole(),
        user.isEnabled(),
        user.getCreatedAt(),
        user.getDeletedAt()
    );
  }
}
