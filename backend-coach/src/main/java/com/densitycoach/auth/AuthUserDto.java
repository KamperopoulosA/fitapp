package com.densitycoach.auth;

import java.time.Instant;
import java.util.UUID;

public record AuthUserDto(
    UUID id,
    String email,
    String displayName,
    UserRole role,
    boolean enabled,
    Instant createdAt
) {
  public static AuthUserDto from(AppUser user) {
    return new AuthUserDto(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole(), user.isEnabled(), user.getCreatedAt());
  }
}
