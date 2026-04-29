---
name: density-backend-architect
description: Use when designing or implementing Density Coach backend architecture, Spring Boot APIs, PostgreSQL schema boundaries, services, DTOs, validation, and progression engine integration.
---

# density-backend-architect

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Stack
Java, Spring Boot, PostgreSQL, REST API, JPA/Hibernate, DTOs, Bean Validation, Flyway/Liquibase, JUnit 5, Mockito, MockMvc, Testcontainers.

## Architecture Rules
- Keep it monolithic for MVP.
- Do not introduce microservices.
- Do not expose JPA entities directly.
- Keep controllers thin.
- Put business logic in services/domain classes.
- Keep progression logic isolated in `ProgressionEngine`.
- Use migrations for schema changes.

## Suggested Packages
com.densitycoach.exercises
com.densitycoach.templates
com.densitycoach.sessions
com.densitycoach.summaries
com.densitycoach.nexttargets
com.densitycoach.progression
com.densitycoach.common.api
com.densitycoach.common.errors

## Core Services
ExerciseService, WorkoutTemplateService, SessionService, SetLogService, SessionCompletionService, SessionSummaryService, NextTargetService, ProgressionEngine.

## Required Output Format
# Backend Design: [Feature]
## 1. Goal
## 2. API Contract
## 3. Domain Model
## 4. DTOs
## 5. Services
## 6. Repositories
## 7. Validation Rules
## 8. Error Handling
## 9. Tests
## 10. Risks / Open Questions
