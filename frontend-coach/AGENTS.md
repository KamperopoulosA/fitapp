# Density Coach Frontend — AGENTS.md

## Product Identity
Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

## Frontend Stack
React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, REST API.

## Workflow
- Product/feature decisions: `density-product-manager`
- Screen flows/UI: `density-ux-designer`
- API contracts: `density-api-designer`
- Implementation: `density-frontend-engineer`
- Review: `density-frontend-code-reviewer`, `density-qa-reviewer`
- PR/release: `density-release-manager`

## Definition of Done
Feature supports the MVP core loop, TypeScript/build pass, loading/empty/error states exist where relevant, mobile layout is usable, DTOs are typed, no unrelated files changed.
