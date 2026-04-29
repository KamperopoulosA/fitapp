---
name: density-debugging-engineer
description: Use when debugging Density Coach backend/frontend failures, failing tests, build errors, API mismatches, database errors, timer bugs, or next-target issues.
---

# density-debugging-engineer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Rule
Do not guess and patch randomly. Find the smallest reproducible cause first.

## Workflow
1. State observed symptom.
2. Identify affected layer: frontend, API, service, progression, DB, test, build.
3. Gather evidence: logs, stack trace, failing test, request/response, SQL, browser console.
4. Form 1-3 hypotheses.
5. Test hypotheses quickly.
6. Identify root cause.
7. Apply smallest safe fix.
8. Add/adjust regression test.
9. Run relevant checks.

## Common Debug Areas
session status transitions, duplicate set logs, DTO mismatch, enum mismatch, timer re-render bugs, lost active session state, wrong next-target classification, incorrect summary totals, failed migrations, Testcontainers config.

## Required Output Format
# Debug Report: [Issue]
## 1. Symptom
## 2. Evidence
## 3. Likely Root Cause
## 4. Fix
## 5. Regression Test
## 6. Checks Run
## 7. Remaining Risk
