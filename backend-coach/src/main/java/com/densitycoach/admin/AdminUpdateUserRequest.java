package com.densitycoach.admin;

import com.densitycoach.auth.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AdminUpdateUserRequest(
    @Email @NotBlank String email,
    @NotBlank String displayName,
    @NotNull UserRole role,
    boolean enabled
) {
}
