package com.densitycoach;

import static org.assertj.core.api.Assertions.assertThat;

import com.densitycoach.auth.AppUserRepository;
import com.densitycoach.templates.WorkoutTemplateRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class PostgresMigrationValidationTest {
  @Container
  static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
      .withDatabaseName("density_coach")
      .withUsername("density_coach")
      .withPassword("density_coach");

  @DynamicPropertySource
  static void postgresProperties(DynamicPropertyRegistry registry) {
    registry.add("spring.datasource.url", postgres::getJdbcUrl);
    registry.add("spring.datasource.username", postgres::getUsername);
    registry.add("spring.datasource.password", postgres::getPassword);
    registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    registry.add("spring.flyway.enabled", () -> "true");
    registry.add("density.auth.disabled", () -> "false");
    registry.add("density.auth.fallback-email", () -> "");
    registry.add("density.jwt.secret", () -> "testcontainers-density-secret");
    registry.add("density.admin.email", () -> "admin@densitycoach.local");
    registry.add("density.admin.password", () -> "ChangeMeAdmin123");
  }

  @Autowired
  private WorkoutTemplateRepository templateRepository;

  @Autowired
  private AppUserRepository userRepository;

  @Test
  void cleanPostgresRunsMigrationsAndValidatesJpaMappings() {
    assertThat(templateRepository.count()).isGreaterThanOrEqualTo(5);
    assertThat(templateRepository.findById("push-b")).isPresent();
    assertThat(userRepository.findByEmailAndDeletedAtIsNull("admin@densitycoach.local")).isPresent();
  }
}
