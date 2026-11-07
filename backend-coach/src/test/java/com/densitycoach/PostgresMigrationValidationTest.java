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
@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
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
  @Autowired private org.springframework.test.web.servlet.MockMvc mvc;
  @Autowired private com.fasterxml.jackson.databind.ObjectMapper json;

  @Test void upgradesAnExistingV12SchemaWithoutLosingSeededRoutines() throws Exception {
    var before = org.flywaydb.core.Flyway.configure().dataSource(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())
        .schemas("upgrade_case").defaultSchema("upgrade_case").target("12").load();
    before.migrate();
    try (var connection = java.sql.DriverManager.getConnection(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword()); var statement = connection.createStatement()) {
      var count = statement.executeQuery("select count(*) from upgrade_case.workout_template"); count.next(); var original = count.getInt(1);
      org.flywaydb.core.Flyway.configure().dataSource(postgres.getJdbcUrl(), postgres.getUsername(), postgres.getPassword())
          .schemas("upgrade_case").defaultSchema("upgrade_case").load().migrate();
      var after = statement.executeQuery("select count(*) from upgrade_case.workout_template"); after.next(); assertThat(after.getInt(1)).isEqualTo(original);
      var version = statement.executeQuery("select max(version::int) from upgrade_case.flyway_schema_history where success"); version.next(); assertThat(version.getInt(1)).isEqualTo(15);
    }
  }

  @Test void simultaneousLostResponseReplayReturnsOneSuccessfulReceipt() throws Exception {
    var registered = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/auth/register")
        .contentType(org.springframework.http.MediaType.APPLICATION_JSON).content(json.writeValueAsString(java.util.Map.of("email", java.util.UUID.randomUUID()+"@test.com", "password", "ConcurrentTest123!", "displayName", "Concurrent tester"))))
        .andReturn().getResponse();
    assertThat(registered.getStatus()).isEqualTo(200);
    var token = "Bearer " + json.readTree(registered.getContentAsString()).path("token").asText();
    var body = json.writeValueAsString(java.util.Map.of("mutations", java.util.List.of(java.util.Map.of("clientMutationId", java.util.UUID.randomUUID().toString(), "operation", "UPDATE_SETTINGS", "schemaVersion", 3,
        "body", com.densitycoach.training.TrainingSettingsDto.defaults()))));
    var gate = new java.util.concurrent.CountDownLatch(1);
    try (var pool = java.util.concurrent.Executors.newFixedThreadPool(2)) {
      java.util.concurrent.Callable<String> replay = () -> { gate.await(); return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/sync/mutations")
          .header("Authorization", token).contentType(org.springframework.http.MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getContentAsString(); };
      var a = pool.submit(replay); var b = pool.submit(replay); gate.countDown();
      var statuses = java.util.List.of(json.readTree(a.get(30, java.util.concurrent.TimeUnit.SECONDS)).path("results").get(0).path("status").asText(), json.readTree(b.get(30, java.util.concurrent.TimeUnit.SECONDS)).path("results").get(0).path("status").asText());
      assertThat(statuses).containsExactlyInAnyOrder("APPLIED", "DUPLICATE");
    }
  }

  @Test
  void cleanPostgresRunsMigrationsAndValidatesJpaMappings() {
    assertThat(templateRepository.count()).isGreaterThanOrEqualTo(5);
    assertThat(templateRepository.findById("push-b")).isPresent();
    assertThat(userRepository.findByEmailAndDeletedAtIsNull("admin@densitycoach.local")).isPresent();
  }
}
