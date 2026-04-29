# Density Coach Backend — AGENTS.md

## Product Identity
Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active session -> set logging -> session completion -> summary -> next target -> history

## Backend Stack
Java, Spring Boot, PostgreSQL, REST API, DTO controllers, service layer business logic, JPA/Hibernate, Flyway/Liquibase, JUnit 5, Mockito, MockMvc, Testcontainers.

## Workflow
- API contracts: `density-api-designer`
- Architecture: `density-backend-architect`
- Next-target rules: `density-progression-engineer`
- Schema/migrations: `density-database-designer`
- Tests: `density-backend-testing-engineer`
- Debugging: `density-debugging-engineer`
- Final QA: `density-qa-reviewer`
- PR/release: `density-release-manager`

## Definition of Done
API contract is clear, DTOs are explicit, business logic is outside controllers, progression/session lifecycle rules are tested, validation/error cases are handled, relevant checks pass.
