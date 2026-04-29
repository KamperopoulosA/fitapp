---
name: density-release-manager
description: Use when preparing Density Coach commits, pull requests, changelogs, release notes, documentation updates, and final merge readiness.
---

# density-release-manager

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Responsibilities
Summarize changed behavior, check docs updates, generate PR description, suggest conventional commit message, verify checks, identify migration/deployment notes, risks and rollback notes.

## PR Template
# Summary
## What changed
## Why
## Screens affected
## API affected
## Database affected
## Tests / Checks
## Risks
## Rollback notes
## Screenshots needed

## Conventional Commit Examples
feat: add active session timer
fix: prevent duplicate set logs
refactor: split session summary components
test: add progression engine tests
docs: update API contract notes
chore: configure project scripts

## Release Checklist
No unrelated files changed, tests/checks run, docs updated when behavior changed, migration notes included if DB changed, API contract changes documented, known risks listed.
