package com.densitycoach.admin;

import com.densitycoach.auth.CurrentUser;
import com.densitycoach.auth.AppUserRepository;
import com.densitycoach.common.errors.ConflictException;
import com.densitycoach.common.errors.NotFoundException;
import com.densitycoach.sessions.SessionStatus;
import com.densitycoach.sessions.TrainingSessionRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {
  private final AppUserRepository userRepository;
  private final TrainingSessionRepository sessionRepository;
  private final CurrentUser currentUser;
  private final AdminAuditService auditService;
  private final PasswordEncoder passwordEncoder;

  public AdminService(
      AppUserRepository userRepository,
      TrainingSessionRepository sessionRepository,
      CurrentUser currentUser,
      AdminAuditService auditService,
      PasswordEncoder passwordEncoder
  ) {
    this.userRepository = userRepository;
    this.sessionRepository = sessionRepository;
    this.currentUser = currentUser;
    this.auditService = auditService;
    this.passwordEncoder = passwordEncoder;
  }

  @Transactional(readOnly = true)
  public AdminOverviewDto overview() {
    return new AdminOverviewDto(
        userRepository.count(),
        userRepository.countByEnabledTrueAndDeletedAtIsNull(),
        sessionRepository.countByStatus(SessionStatus.COMPLETED)
    );
  }

  @Transactional(readOnly = true)
  public List<AdminUserRowDto> users() {
    return userRepository.findAll().stream().map(AdminUserRowDto::from).toList();
  }

  @Transactional(readOnly = true)
  public List<AdminRecentSessionDto> recentSessions() {
    return sessionRepository.findAllByStatusOrderByStartedAtDesc(SessionStatus.COMPLETED, PageRequest.of(0, 20))
        .stream()
        .map(AdminRecentSessionDto::from)
        .toList();
  }

  @Transactional
  public AdminUserRowDto updateUser(UUID userId, AdminUpdateUserRequest request) {
    var user = userRepository.findById(userId)
        .orElseThrow(() -> new NotFoundException("User not found: " + userId));
    if (user.isDeleted()) {
      throw new ConflictException("Deleted users cannot be edited");
    }
    var currentUserId = currentUser.id();
    var normalizedEmail = request.email().toLowerCase();
    userRepository.findByEmail(normalizedEmail)
        .filter(existing -> !existing.getId().equals(userId))
        .ifPresent(existing -> {
          throw new ConflictException("Email is already registered");
        });
    if (user.getId().equals(currentUserId) && (!request.enabled() || request.role() != user.getRole())) {
      throw new ConflictException("You cannot disable or change the role of your own admin account");
    }
    var beforeProfile = user.getEmail() + " / " + user.getDisplayName();
    var beforeRole = user.getRole().name();
    var beforeEnabled = Boolean.toString(user.isEnabled());
    user.updateProfile(normalizedEmail, request.displayName());
    user.updateRole(request.role());
    user.setEnabled(request.enabled());
    var afterProfile = user.getEmail() + " / " + user.getDisplayName();
    if (!beforeProfile.equals(afterProfile)) {
      auditService.record(currentUserId, userId, AdminAuditAction.USER_PROFILE_UPDATED, beforeProfile, afterProfile);
    }
    if (!beforeRole.equals(user.getRole().name())) {
      auditService.record(currentUserId, userId, AdminAuditAction.USER_ROLE_CHANGED, beforeRole, user.getRole().name());
    }
    if (!beforeEnabled.equals(Boolean.toString(user.isEnabled()))) {
      auditService.record(currentUserId, userId, AdminAuditAction.USER_ENABLED_CHANGED, beforeEnabled, Boolean.toString(user.isEnabled()));
    }
    return AdminUserRowDto.from(user);
  }

  @Transactional
  public void deleteUser(UUID userId) {
    var actorUserId = currentUser.id();
    if (actorUserId.equals(userId)) {
      throw new ConflictException("You cannot delete your own admin account");
    }
    var user = userRepository.findById(userId)
        .orElseThrow(() -> new NotFoundException("User not found: " + userId));
    if (user.isDeleted()) {
      return;
    }
    var sessionCount = sessionRepository.countByUserId(userId);
    if (sessionCount > 0) {
      var before = user.getEmail() + " / enabled=" + user.isEnabled();
      user.softDelete(actorUserId);
      auditService.record(actorUserId, userId, AdminAuditAction.USER_SOFT_DELETED, before, "soft-deleted with training history");
    } else {
      auditService.record(actorUserId, userId, AdminAuditAction.USER_HARD_DELETED, user.getEmail(), "hard-deleted with no training history");
      userRepository.delete(user);
    }
  }

  @Transactional
  public void resetPassword(UUID userId, AdminResetPasswordRequest request) {
    var user = userRepository.findById(userId)
        .orElseThrow(() -> new NotFoundException("User not found: " + userId));
    if (user.isDeleted()) {
      throw new ConflictException("Deleted users cannot receive password resets");
    }
    user.updatePassword(passwordEncoder.encode(request.newPassword()));
    auditService.record(currentUser.id(), userId, AdminAuditAction.PASSWORD_RESET, "password-hash", "reset");
  }

  @Transactional(readOnly = true)
  public List<AdminAuditLogDto> auditLog() {
    return auditService.latest();
  }
}
