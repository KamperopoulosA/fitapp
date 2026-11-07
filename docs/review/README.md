# Density Coach: Codebase Assessment

Review date: 2026-09-19. Baseline: `8d91820220e7d3e2f9b13019a89c49397c41dd7d` plus the existing uncommitted offline PIN and Android networking changes. This is an assessment of the working tree, not just the committed release.

## Reading Order

1. [BRD: business requirements](brd.md): purpose, users, business rules, priorities, and acceptance criteria.
2. [FSD: functional specification](fsd.md): implemented screens, workflows, APIs, and incomplete behavior.
3. [TDD: technical design](tdd.md): implementation, data model, AI, offline architecture, and quality attributes. Here TDD means Technical Design Document; test-driven development scenarios are in the testing document.
4. [Findings register](findings.md): prioritized defects, evidence, reproductions, and fixes to implement.
5. [Test and coverage strategy](testing-and-coverage.md): fresh results, limits of existing tests, mutation/architecture/offline testing, and release gates.
6. [System diagram](diagrams/system.puml), [completion sequence](diagrams/completion.puml), and [offline sync sequence](diagrams/offline-sync.puml): editable PlantUML source.

## Assessment

Density Coach is a substantial private-beta implementation, not a mockup. It has real accounts, authorization, persisted workouts, per-exercise deterministic progression, bounded AI candidate selection, asynchronous coaching, an exercise catalog, training profiles, metrics, and Android packaging.

The central risk is the gap between feature presence and end-to-end reliability. Offline components exist, but replay ordering, entity mappings, retry semantics, account ownership, and post-sync reconciliation are not yet trustworthy enough to describe the app as fully offline-ready. The AI integration genuinely participates in target selection, but candidate generation does not consistently preserve the deterministic safety floor.

Recommended release posture: supervised private-beta testing, with offline synchronization and AI candidate safety treated as release blockers. This is an engineering judgment, not a claim that every online workflow fails.

## Evidence Snapshot

| Measurement | Observed |
|---|---|
| Backend production Java | 155 files; 7,530 nonblank lines |
| Backend test classes | 12; 1,662 nonblank lines |
| Frontend production TS/TSX | 82 files; 7,291 nonblank lines |
| Frontend test files | 18; 1,008 nonblank lines |
| Flyway migrations | 9, V1 through V9 |
| Backend tests, fresh run | 60 discovered; 59 passed; 1 skipped; no failures/errors |
| Frontend tests, fresh run | 34 passed in 18 files |
| Frontend typecheck, fresh run | Passed |
| Line/branch coverage | Unknown: instrumentation/reporting is not configured |
| Mutation score | Unknown: no mutation tooling configured |
| Browser/Android E2E | Not executed in this assessment; no project E2E runner configured |

Counts use source files under `src/main/java`, `src/test/java`, and `frontend-coach/src`; nonblank lines include comments and are not executable-line counts. Android boilerplate tests are not included in the application test totals.

The PostgreSQL migration test skipped because Testcontainers could not obtain a usable Docker environment. Most backend integration tests use H2 with Flyway disabled. A green Maven result here therefore does not prove PostgreSQL migration or transaction correctness.

## Immediate Priorities

| Priority | Work | Why |
|---|---|---|
| P1 | Account-scoped offline storage and queues | Prevent one account reading/replaying another account's local work |
| P1 | Ordered replay, distinct entity IDs, reliable retries | Prevent failed sync and silent queue deletion |
| P1 | Enforce deload/reduced-load constraints on all AI candidates | Preserve the actual safety floor, not just the decision label |
| P1 | PostgreSQL transaction and large-payload replay tests | Mocks/H2 miss rollback and schema-size failures |
| P1 | CORS PUT and mobile sync controls | Make profile save and recovery usable in the APK |
| P2 | Official-summary reconciliation and full offline reads | Complete the offline user journey |
| P2 | Separate AI decision audit from advice job lifecycle | Make pending/generated status accurate |
| P2 | Unit-aware progress metrics and bounded history queries | Improve correctness and scalability |

## Scope And Confidence

Findings are labeled as direct code evidence or runtime risks requiring reproduction. Existing tests were rerun; no product fixes, new dependencies, coverage instrumentation, APK rebuild, commit, or push were performed for this review. No real athlete data or live LLM was used. PlantUML sources are supplied, but were not rendered in this pass.

These documents describe current behavior and explicitly label recommendations. Earlier plans and README claims are not treated as proof of implementation. The review focuses most deeply on workout completion, auth, offline replay, AI, progress metrics, and release verification; it is not a penetration test or a proof that all defects have been found.
