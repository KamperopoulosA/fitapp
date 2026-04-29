---
name: density-api-designer
description: Use when designing, reviewing, or changing Density Coach REST API contracts between React frontend and Spring Boot backend.
---

# density-api-designer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Role
Design small, predictable REST API contracts for templates, sessions, set logs, summaries, next targets, and history.

## Principles
Use `/api/v1`, plural resource names, explicit DTOs, consistent errors, frontend-friendly responses. Do not expose JPA entities. Keep progression logic out of frontend and controllers.

## Core Resources
Exercise, WorkoutTemplate, Session, SetLog, SessionSummary, NextTarget.

## MVP Endpoints
GET /api/v1/exercises
GET /api/v1/templates
GET /api/v1/templates/{templateId}
POST /api/v1/sessions
GET /api/v1/sessions/active
GET /api/v1/sessions/{sessionId}
POST /api/v1/sessions/{sessionId}/sets
PATCH /api/v1/sessions/{sessionId}/sets/{setLogId}
POST /api/v1/sessions/{sessionId}/complete
GET /api/v1/sessions/{sessionId}/summary
GET /api/v1/next-targets/latest?exerciseId={exerciseId}
GET /api/v1/sessions?exerciseId={exerciseId}&page=0&size=20

## Important DTOs
StartSessionRequest, SessionDto, SessionBlockDto, LogSetRequest, SetLogDto, UpdateSetLogRequest, CompleteSessionRequest, CompleteSessionResponse, SessionSummaryDto, NextTargetDto, PageResponse<T>, ApiErrorResponse.

## Status Codes
200 read/update, 201 created, 204 no content, 400 malformed, 401 unauthenticated, 403 forbidden, 404 missing, 409 invalid state/duplicate, 422 validation, 500 unexpected.

## Required Output Format
# API Design: [Feature]
## 1. Goal
## 2. Endpoints
## 3. Request DTOs
## 4. Response DTOs
## 5. Validation Rules
## 6. Error Cases
## 7. Frontend Usage Notes
## 8. Backend Implementation Notes
## 9. Open Questions
