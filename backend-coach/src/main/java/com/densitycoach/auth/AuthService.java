package com.densitycoach.auth;

import com.densitycoach.common.errors.ConflictException;
import com.densitycoach.common.errors.ValidationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
  private final AppUserRepository repository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;
  private final CurrentUser currentUser;

  public AuthService(
      AppUserRepository repository,
      PasswordEncoder passwordEncoder,
      JwtService jwtService,
      CurrentUser currentUser
  ) {
    this.repository = repository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.currentUser = currentUser;
  }

  @Transactional
  public AuthResponse register(RegisterRequest request) {
    var email = request.email().toLowerCase();
    if (repository.existsByEmail(email)) {
      throw new ConflictException("Email is already registered");
    }
    var user = repository.save(new AppUser(
        email,
        passwordEncoder.encode(request.password()),
        request.displayName(),
        UserRole.USER
    ));
    return new AuthResponse(jwtService.createToken(user), AuthUserDto.from(user));
  }

  @Transactional(readOnly = true)
  public AuthResponse login(LoginRequest request) {
    var user = repository.findByEmailAndDeletedAtIsNull(request.email().toLowerCase())
        .orElseThrow(() -> new ValidationException("Invalid email or password"));
    if (!user.isEnabled()) {
      throw new ValidationException("Account is disabled. Contact admin to restore access.");
    }
    if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
      throw new ValidationException("Invalid email or password");
    }
    return new AuthResponse(jwtService.createToken(user), AuthUserDto.from(user));
  }

  @Transactional
  public void changePassword(ChangePasswordRequest request) {
    var user = currentUser.require();
    if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
      throw new ValidationException("Current password is incorrect");
    }
    user.updatePassword(passwordEncoder.encode(request.newPassword()));
  }
}
