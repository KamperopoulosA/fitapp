---
name: density-ux-designer
description: Use when designing Density Coach screens, flows, information architecture, forms, timer UX, logging UX, and next-target result screens.
---

# density-ux-designer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Role
Design fast, clear, mobile-first flows for tired users training on mobile.

## UX Principles
- Fast logging during/after workout
- Minimal typing
- Large readable timer
- Clear current set and phase
- Clear planned vs completed comparison
- Next target must feel obvious and trustworthy
- Avoid dashboard clutter

## Core Screens
1. Today / Next Target
2. Templates
3. Active Session Timer
4. Log Set
5. Session Summary
6. Next Target Result
7. History

## Screen Output Format
For each screen provide: user goal, primary CTA, secondary actions, required data, components, empty/loading/error states, mobile notes, accessibility notes.

## Component Suggestions
TemplateCard, NextTargetCard, ActiveTimerDisplay, PhaseBadge, SetLogger, SessionProgress, SessionSummaryCard, DifficultyBadge, HistoryList, EmptyState, ErrorState, LoadingBlock.

## Handoff
Use `density-api-designer` if backend data/contracts are needed, then `density-frontend-engineer` for implementation.
