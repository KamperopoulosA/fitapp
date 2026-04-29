---
name: density-qa-reviewer
description: Use before accepting Density Coach changes. Reviews feature behavior, edge cases, UI states, API compatibility, test coverage, regression risk, and MVP core-loop fit.
---

# density-qa-reviewer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## QA Priorities
1. Does the feature match approved scope?
2. Does it support the core loop?
3. Are edge cases handled?
4. Are loading/empty/error states handled?
5. Are frontend DTOs aligned with backend DTOs?
6. Are session and next-target behaviors correct?
7. Are relevant tests/checks run?
8. Are there unrelated changes?
9. Does this introduce generic fitness-app scope creep?

## Core Flow QA
Check: choose template -> start session -> log sets -> fail/skip/correct set where required -> complete session -> summary correct -> next target visible/understandable -> history updates.

## Required Output Format
# QA Review: [Feature]

## Result
Pass / Fail / Pass with Notes

## Blocking Issues
## Non-Blocking Issues
## Edge Cases Checked
## Tests / Checks Evidence
## Regression Risks
## Final Recommendation
Accept / Fix first / Needs product clarification
