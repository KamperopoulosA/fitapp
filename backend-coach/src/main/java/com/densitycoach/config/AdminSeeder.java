package com.densitycoach.config;

import com.densitycoach.auth.AppUser;
import com.densitycoach.auth.AppUserRepository;
import com.densitycoach.auth.UserRole;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminSeeder implements CommandLineRunner {
  private final AppUserRepository repository;
  private final PasswordEncoder passwordEncoder;
  private final String adminEmail;
  private final String adminPassword;

  public AdminSeeder(
      AppUserRepository repository,
      PasswordEncoder passwordEncoder,
      @Value("${density.admin.email:admin@densitycoach.local}") String adminEmail,
      @Value("${density.admin.password:ChangeMeAdmin123}") String adminPassword
  ) {
    this.repository = repository;
    this.passwordEncoder = passwordEncoder;
    this.adminEmail = adminEmail;
    this.adminPassword = adminPassword;
  }

  @Override
  public void run(String... args) {
    if (!repository.existsByEmail(adminEmail.toLowerCase())) {
      repository.save(new AppUser(
          adminEmail,
          passwordEncoder.encode(adminPassword),
          "Density Admin",
          UserRole.ADMIN
      ));
    }
  }
}
