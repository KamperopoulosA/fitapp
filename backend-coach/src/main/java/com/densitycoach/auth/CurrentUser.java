package com.densitycoach.auth;

import com.densitycoach.common.errors.NotFoundException;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {
  private final AppUserRepository repository;
  private final String fallbackEmail;

  public CurrentUser(
      AppUserRepository repository,
      @Value("${density.auth.fallback-email:}") String fallbackEmail
  ) {
    this.repository = repository;
    this.fallbackEmail = fallbackEmail;
  }

  public AppUser require() {
    var authentication = SecurityContextHolder.getContext().getAuthentication();
    if (authentication != null && authentication.getPrincipal() instanceof AppUser user) {
      return repository.findById(user.getId())
          .orElseThrow(() -> new NotFoundException("Authenticated user not found"));
    }
    if (fallbackEmail != null && !fallbackEmail.isBlank()) {
      return repository.findByEmail(fallbackEmail.toLowerCase())
          .orElseThrow(() -> new NotFoundException("Fallback user not found"));
    }
    throw new NotFoundException("Authenticated user not found");
  }

  public UUID id() {
    return require().getId();
  }
}
