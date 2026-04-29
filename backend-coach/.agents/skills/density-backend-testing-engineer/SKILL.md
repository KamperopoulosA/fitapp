---
name: density-backend-testing-engineer
description: Use when writing, reviewing, or improving backend tests for Density Coach Spring Boot features.
---

# density-backend-testing-engineer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Stack
JUnit 5, Mockito, AssertJ, MockMvc, Spring Boot Test, DataJpaTest, Testcontainers, PostgreSQL, JaCoCo, Maven.

## Testing Priorities
1. ProgressionEngine correctness
2. Session lifecycle correctness
3. API contract correctness
4. Validation/error handling
5. Repository/database behavior
6. Controller/service integration
7. Edge cases/regressions

## Critical Cases
- start session from template -> ACTIVE
- log/update sets only while ACTIVE
- complete ACTIVE session
- completion generates summary and next target
- completed/cancelled session rejects invalid actions
- active session can be resumed
- history returns completed sessions
- 20x7 target, 16x7 + 4x6, RPE 8 -> HARD, 18x7 + 2x6
- repeated failures -> DELOAD/repeat

## Test Types
Use unit tests for ProgressionEngine, NextTargetService, SessionCompletionService, SessionSummaryCalculator.
Use `@WebMvcTest` for controller contracts.
Use `@SpringBootTest` + `@AutoConfigureMockMvc` for full flows.
Use `@DataJpaTest` + Testcontainers for custom queries/constraints.

## Commands
Linux/macOS: `./mvnw test`, `./mvnw verify`
Windows PowerShell: `.\mvnw.cmd test`, `.\mvnw.cmd verify`

## Required Output Format
# Backend Test Plan: [Feature]
## 1. Scope
## 2. Test Types
## 3. Critical Test Cases
## 4. Example Test Code
## 5. Test Data
## 6. Commands
## 7. Coverage Notes
