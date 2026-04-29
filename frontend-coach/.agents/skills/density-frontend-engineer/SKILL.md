---
name: density-frontend-engineer
description: Use when implementing Density Coach frontend features in React, Vite, TypeScript, Tailwind, React Router, and TanStack Query.
---

# density-frontend-engineer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Stack
React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, REST API.

Avoid Next.js-specific patterns, server components, unnecessary UI frameworks, and premature global state libraries.

## Feature Structure
src/
  app/
  features/
    templates/
    sessions/
    active-session/
    next-targets/
    history/
  shared/

Each feature may contain api/, components/, hooks/, pages/, types.ts.

## Implementation Rules
- Use local state first.
- Use TanStack Query for server state.
- Use typed DTOs. Never use `any` for backend responses.
- Put API calls in feature-level api/ folders or shared api utilities.
- Use loading, empty, and error states.
- Do not generate progression decisions in the frontend.
- If backend is not ready, create typed mock adapters and document assumptions.

## Active Timer Rules
Timer must be readable, mobile-first, one-hand usable, clear under fatigue, and forgiving. Keep timer state isolated and avoid re-rendering the whole page every second.

## Definition of Done
Supports approved MVP scope, TypeScript/build pass, main user flow works, loading/error/empty states exist, mobile layout usable, DTOs typed, no unrelated files changed.
