---
name: java-spring
description: Spring Boot backend development guidance for designing, implementing, reviewing, and testing Spring applications. Use when working on Spring Boot controllers, services, repositories, DTOs, validation, configuration, security, JPA, transactions, logging, tests, migrations, REST APIs, or Spring AI integration.
---

# Java Spring Skill

## Purpose

Help write high-quality Spring Boot applications with clear domain boundaries, explicit dependencies, safe configuration, consistent APIs, reliable persistence, and focused tests.

Prefer project conventions over generic framework advice. In this repo, inspect existing package structure, DTO mapping, Flyway migrations, service boundaries, and tests before editing.

## Project Structure

Prefer organizing by feature/domain rather than broad technical layers when the codebase allows it.

Examples:

```text
com.example.app.order
com.example.app.user
com.example.app.sync
```

Within a feature, keep controllers thin, services authoritative for business logic, repositories persistence-focused, and DTOs separate from JPA entities.

## Dependency Injection

Use constructor injection for required dependencies. Mark dependencies `private final`.

```java
@Service
public class TrainingProfileService {
    private final TrainingProfileRepository repository;

    public TrainingProfileService(TrainingProfileRepository repository) {
        this.repository = repository;
    }
}
```

Avoid field injection. Avoid service locators unless there is a framework-level reason.

## Configuration

Use externalized configuration through `application.yml`, profiles, and environment variables.

Use `@ConfigurationProperties` for grouped config values when there are multiple related properties or validation requirements.

Never hardcode secrets. Production secrets must come from environment variables or a secret manager.

When adding AI/provider settings, keep provider-specific values behind properties and make local defaults explicit.

## Web Layer

Design REST endpoints around use cases and resources. Keep controllers thin:

- authenticate and authorize through Spring Security
- validate request DTOs with Bean Validation
- call application services
- return response DTOs

Do not expose JPA entities directly to clients.

Use `@ControllerAdvice` and `@ExceptionHandler` for consistent error responses.

## DTOs And Validation

Use DTOs for input and output. Validate request DTOs with annotations such as:

```java
@NotNull
@NotBlank
@Size
@Min
@Max
@Valid
```

Perform business-rule validation in services, not only annotation validation.

## Service Layer

Put business logic in `@Service` classes. Keep services stateless where possible.

Use `@Transactional` at the service boundary where a use case needs consistency. Prefer narrow transaction scopes.

When a use case has side effects such as AI calls, external calls, or async work, be explicit about whether the side effect happens inside or outside the transaction.

## Data Layer

Use Spring Data JPA repositories for standard persistence.

For complex reads, prefer clear repository methods, explicit `@Query`, or DTO projections when only partial data is needed.

Avoid N+1 query patterns. Use fetch joins, entity graphs, projections, or service-level batching when needed.

Use Flyway migrations for schema changes. Keep migrations forward-only and review defaults/nullability carefully.

## Security

Use Spring Security for authentication and authorization.

Always encode passwords with a strong password encoder such as BCrypt.

Protect user-owned data at service or query level. Tests should prove users cannot access each other's records.

Avoid logging tokens, passwords, secrets, or sensitive health/profile notes.

## Logging

Use SLF4J parameterized logging:

```java
private static final Logger logger = LoggerFactory.getLogger(MyClass.class);

logger.info("Processing user {}", userId);
```

Do not concatenate log strings in hot paths. Include useful identifiers, but avoid sensitive data.

## Testing

Use the narrowest test type that proves the behavior:

- unit tests with JUnit 5 and Mockito for pure service logic
- `@WebMvcTest` for controller behavior
- `@DataJpaTest` for repository mappings and queries
- `@SpringBootTest` for integration behavior
- Testcontainers when a real database or broker matters

For progression, sync, and AI guardrails, prefer service-level tests that prove fallback, idempotency, ownership, and transaction behavior.

## Spring AI

Use Spring AI through provider-agnostic interfaces where possible. Keep the deterministic domain decision canonical unless the product explicitly accepts an AI-enhanced choice.

For LLM outputs:

- use structured DTOs instead of free-form parsing
- keep prompts explicit about constraints
- apply guardrails after the model response
- handle timeout, provider error, invalid output, low confidence, and unsafe advice
- audit accepted and rejected decisions

Do not let a model invent identifiers or target values when the service can provide bounded candidates.

## Backend Review Checklist

Check:

- controllers do not contain business logic
- services own transactions and domain decisions
- DTOs are used instead of exposing entities
- validation exists at API and business-rule levels
- repository queries are scoped to the authenticated user
- migrations are safe for existing data
- config has no production secrets or unsafe defaults
- logs are useful and do not leak sensitive data
- tests cover success, failure, auth, ownership, and edge cases
- AI and external calls have fallback paths
