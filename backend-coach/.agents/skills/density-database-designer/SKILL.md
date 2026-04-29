---
name: density-database-designer
description: Use when designing or reviewing Density Coach PostgreSQL schema, migrations, JPA entities, indexes, constraints, and persistence rules.
---

# density-database-designer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Core Tables
exercises, workout_templates, workout_template_blocks, sessions, session_blocks, set_logs, session_summaries, next_targets.

## Design Rules
Use migrations for schema changes. Use clear foreign keys. Add indexes for history and latest next target. Preserve enough data to reproduce session summary and next target. Do not design a generic fitness platform schema.

## Important Constraints
Session status: ACTIVE / COMPLETED / CANCELLED.
Set log status: COMPLETED / FAILED / SKIPPED.
completed_reps >= 0.
set_number >= 1.
Prevent or intentionally handle duplicate set logs for same session_block_id + set_number.

## Suggested Indexes
sessions(status, started_at)
sessions(completed_at)
set_logs(session_id)
set_logs(session_block_id, set_number)
next_targets(exercise_id, created_at)

## Required Output Format
# Database Design: [Feature]
## 1. Tables Affected
## 2. New Columns / Tables
## 3. Relationships
## 4. Constraints
## 5. Indexes
## 6. Migration Notes
## 7. JPA Mapping Notes
## 8. Test Cases
## 9. Risks / Open Questions
