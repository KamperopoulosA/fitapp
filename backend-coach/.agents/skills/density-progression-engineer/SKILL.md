---
name: density-progression-engineer
description: Use when designing, implementing, or reviewing Density Coach next-target logic for EMOM, density blocks, weighted bodyweight training, high-volume sets, deloads, repeats, and progression decisions.
---

# density-progression-engineer

Density Coach is not a generic fitness app. It is a timer + logger for EMOM/density calisthenics that gives the next exact target after each completed session.

Core loop:
template -> active EMOM/density session -> session logging -> session summary -> next target recommendation -> history

Protect this loop. Avoid generic fitness-app scope creep such as social feed, nutrition, complex analytics, wearable integrations, payments, AI chat coach, or running-plan generation in MVP.


## Core Rule
Use deterministic rules first. AI may explain, but rules decide.

## Inputs
exercise, load, interval type, target sets, target reps, completed reps per set, failed/skipped sets, bodyweight fallback sets, RPE, difficulty, notes, previous targets, repeated failures.

## Output
classification: EASY / NORMAL / HARD / FAILED / DELOAD
targetText
progressionLever
explanation
confidence
optional safety/recovery note

## Progression Principles
Be conservative when RPE is high. Prefer repeat over aggressive progression when unclear. Reward completed sessions with small progressions. Convert failed sets gradually. Reduce volume/load after repeated failures. Mention bodyweight fallback when relevant.

## Example Rules
Target 20x7, completed 16x7 + 4x6, RPE 8 -> HARD, next 18x7 + 2x6.
Target 20x7, completed 20x7, RPE 7 -> NORMAL/EASY, small progression.
Target 20x7, completed 8x7 + 8x6 + 4x5, RPE 9 -> FAILED/HARD, repeat or deload.

## Required Output Format
# Progression Design: [Scenario / Feature]
## 1. Inputs
## 2. Classification Rule
## 3. Next Target Rule
## 4. Explanation Rule
## 5. Edge Cases
## 6. Test Cases
## 7. Open Questions
