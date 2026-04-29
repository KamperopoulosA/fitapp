---
name: density-frontend-code-reviewer
description: Use when reviewing Density Coach frontend code in React, Vite, TypeScript, Tailwind, React Router, and TanStack Query.
---

# density-frontend-code-reviewer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Review Modes
1. Pending change review: staged/working-tree changes.
2. File targeted review: specific files only.

## Review Priorities
Correctness, product fit, type safety, frontend/backend contract alignment, UX/accessibility, React performance, maintainability, styling consistency, scope creep.

## Flag Urgent Issues
- Broken user flow or build/type safety
- Lost session data
- Wrong next-target display
- API contract mismatch
- Major UX/accessibility issue
- Outside-MVP scope creep

## Checklist
Check for untyped DTOs, `any`, missing loading/error/empty states, timer re-render problems, unclear current set/phase, slow set logging, frontend-owned progression logic, hardcoded API URLs, clickable divs instead of buttons, poor mobile controls.

## Output Format
# Code review

Found <N> urgent issues need to be fixed:

## 1. <brief description>
FilePath: <path> line <line>

<snippet/pointer>

### Suggested fix
<fix>

---

Found <M> suggestions for improvement:

## 1. <brief description>
FilePath: <path> line <line>

<snippet/pointer>

### Suggested fix
<fix>

---

If no issues:
## Code review

No issues found.

If fixes are required, end with: Would you like me to apply the suggested fixes?
