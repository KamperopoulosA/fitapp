package com.densitycoach.admin;

import java.util.List;
import java.util.UUID;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
  private final AdminService service;

  public AdminController(AdminService service) {
    this.service = service;
  }

  @GetMapping("/overview")
  AdminOverviewDto overview() {
    return service.overview();
  }

  @GetMapping("/users")
  List<AdminUserRowDto> users() {
    return service.users();
  }

  @GetMapping("/sessions/recent")
  List<AdminRecentSessionDto> recentSessions() {
    return service.recentSessions();
  }

  @GetMapping("/audit-log")
  List<AdminAuditLogDto> auditLog() {
    return service.auditLog();
  }

  @PatchMapping("/users/{userId}")
  AdminUserRowDto updateUser(@PathVariable UUID userId, @Valid @RequestBody AdminUpdateUserRequest request) {
    return service.updateUser(userId, request);
  }

  @DeleteMapping("/users/{userId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteUser(@PathVariable UUID userId) {
    service.deleteUser(userId);
  }

  @PostMapping("/users/{userId}/reset-password")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void resetPassword(@PathVariable UUID userId, @Valid @RequestBody AdminResetPasswordRequest request) {
    service.resetPassword(userId, request);
  }
}
