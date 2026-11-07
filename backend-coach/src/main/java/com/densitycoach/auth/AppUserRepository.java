package com.densitycoach.auth;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {
  @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
  @org.springframework.data.jpa.repository.Query("select u from AppUser u where u.id = :id")
  Optional<AppUser> lockForSync(@org.springframework.data.repository.query.Param("id") UUID id);
  Optional<AppUser> findByEmail(String email);
  Optional<AppUser> findByEmailAndDeletedAtIsNull(String email);
  boolean existsByEmail(String email);
  long countByEnabledTrue();
  long countByEnabledTrueAndDeletedAtIsNull();
}
