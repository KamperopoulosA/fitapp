# Test Evidence, Coverage And Verification Strategy

Assessment date: 2026-09-19. This document describes existing evidence and proposed tests; the proposed suites/tooling have not been installed or executed in this review.

## 1. Fresh Verification

| Command | Result |
|---|---|
| `backend-coach`: `./mvnw.cmd "-DargLine=-Dnet.bytebuddy.experimental=true" test` | BUILD SUCCESS; 60 discovered, 59 passed, 1 skipped, 0 failures/errors |
| `frontend-coach`: `npm.cmd test` | 18 files, 34 tests passed |
| `frontend-coach`: `npm.cmd run typecheck` | Passed |

Initial sandbox attempts failed before tests because Vite could not access its configuration and Maven could not access dependencies. The successful reruns used approved expanded access. Those startup failures were environmental, not failing application assertions.

The PostgreSQL Testcontainers migration suite skipped. Backend tests ran with Java 25.0.3, while the project/CI target is Java 21. No fresh Android build, physical-device smoke, browser E2E, provider evaluation, production load/security scan, coverage instrumented run or restore drill was performed. Prior build results are not counted as current evidence.

## 2. Backend Coverage Of Behavior

| Suite | Tests | What it demonstrates | Important missing cases |
|---|---:|---|---|
| AuthControllerSecurityTest | 12 | Registration/login/account states/password changes/admin audit/role basics | Comprehensive ownership, token edges, CORS PUT, rate limits, existing-token revocation |
| ProgressionEngineTest | 11 | Selected progression scenarios, stress, mixed exercises, recent hard sessions | Threshold boundaries, property invariants, all modes/units, history/cooldown combinations |
| SessionCompletionControllerTest | 8 | Complete/summary, empty finish, mixed units, duplicate finish, validation, slow async advice | Bounded decision timeout, concurrent completion, durable async lifecycle |
| SessionLifecycleControllerTest | 8 | Start/read/resume/cancel/conflict/missing template | Concurrent start, real DB uniqueness, owner isolation on every route |
| SetLoggingControllerTest | 6 | Complete/failed/skipped, update, duplicate logical set, validation | Concurrent upsert, idempotency payload mismatch, retry after lost response |
| ProgressionAiOrchestratorTest | 4 | Advice capture, disabled path, medical/adjustment rejection | Provider contract, retry/outbox, malformed/NaN/null content, unsafe content display |
| WorkoutTemplateControllerTest | 3 | Seeded list/detail/not-found behavior | User-owned CRUD, validation, authorization, metadata/filter correctness |
| ProgressionAiDecisionEnhancerTest | 2 | Valid candidate acceptance and unknown-candidate rejection | Deload/load floor, timeout/error, constraints, finite confidence, malformed selections |
| CoachServiceTest | 2 | Pending without record; disabled fallback | Real decision audit followed by pending/generated advice; all endpoint statuses/ownership |
| SyncServiceTest | 2 | Successful duplicate; first conflict audit | Actual replay chain, failed retry, mapping restoration, transactions, payload sizes |
| SessionServiceTest | 1 | Completion collaborator orchestration | Concurrent/restart/failure behavior |
| PostgresMigrationValidationTest | 1 skipped | No fresh executed evidence | Mandatory clean and upgrade migration/production-DB verification |

Dedicated profile/catalog/progress API integration suites were not found. Security tests cover useful cases but do not prove every resource is user-isolated.

## 3. Frontend Coverage Of Behavior

The 34 tests cover API header merging, selected API wrappers, auth storage and rejected-token handling, offline PIN hash/lockout, friendly error-copy helper, memory-store operations, queue helper behavior, local summary construction, pending summary reads, resume-on-conflict, numeric inputs, pending polling predicate, source labels, and selected markup.

Limits that matter:

- `offlineDb.test.ts` has no IndexedDB implementation setup; jsdom runs the memory fallback. Its test name says durable but does not prove durable storage, key ordering, transaction completion, quota handling or reload persistence.
- `syncOfflineQueue.test.ts` checks `/me` and 401 with mocked server behavior. It cannot expose backend mapping/rollback/idempotency defects.
- `ActiveSessionPage.test.tsx` checks a queued-completion helper, not a user pressing Finish and reaching the correct summary.
- `exercisesPage.test.tsx` asserts wrapping classes/links. jsdom does not measure actual overlap, font layout or touch targets.
- No real browser/Capacitor cold-start, offline persistence, service worker upgrade or physical-device test is automated.

## 4. Numeric Code Coverage

Current line, instruction, branch, statement and function coverage are **unknown**, not zero and not implied by the pass count. `pom.xml` has no JaCoCo plugin; the frontend has no coverage provider/configuration/threshold. There is no mutation score.

Proposed instrumentation:

| Scope | Tool/metric | Reporting policy |
|---|---|---|
| Java | JaCoCo line/instruction/branch/missed complexity | Include all production packages, with documented exclusions only for truly generated code |
| TS/TSX | Vitest coverage provider matched to installed Vitest | Include all production source, including files never imported by tests |
| Java assertions | PIT mutation testing, compatible JUnit integration | Focus initially on progression/candidates/replay/auth decisions |
| TS assertions | A compatible TypeScript mutation runner after version validation | Focus on queue status/removal/order, account scoping and auth transitions |

Line coverage measures execution; mutation testing asks whether changing behavior makes tests fail. JaCoCo branch coverage does not count exception handling as branches, so explicit error-path cases remain essential. See [JaCoCo counters](https://www.jacoco.org/jacoco/trunk/doc/counters.html), [Vitest coverage](https://vitest.dev/guide/coverage.html), and [PIT's explanation](https://pitest.org/).

Proposed gates after collecting a baseline: critical progression/auth/sync decision logic >=90% branch coverage; changed critical code >=90% line coverage; targeted mutation score initially >=80%, with all surviving safety/data-loss mutants triaged. These are proposed engineering goals, not current scores. Do not exclude difficult code just to hit a number; document equivalent mutants and test timeouts separately.

## 5. Offline And Sync Test Matrix

| ID | Scenario | Required assertion | Layer / priority |
|---|---|---|---|
| O01 | Online setup -> PIN -> network off -> cold restart | Correct user unlocks; raw PIN absent; cached routines readable | Browser + APK / P1 |
| O02 | Offline start -> multiple logs -> edit -> finish | Reload retains all values and one pending summary | Real IndexedDB browser / P1 |
| O03 | Mutation IDs sort completion before start | Replay still follows dependencies | IndexedDB + sync integration / P1 |
| O04 | START -> LOG1 -> LOG2 -> COMPLETE | Session mapping remains session ID; each log has its own map | PostgreSQL integration / P1 |
| O05 | Server commits but response is lost | Retry returns same receipt/mappings; no duplicate records | HTTP fault injection + DB / P1 |
| O06 | First conflict -> resolve -> retry same mutation | No false duplicate; data remains until successful apply | Backend/client integration / P1 |
| O07 | Failed result in HTTP 200 batch | Client shows failure; retains failed/dependent writes | Unit + browser / P1 |
| O08 | A queues, signs out; B logs in | No A cache visible/replayed under B; A can recover later | Browser + API / P1 |
| O09 | Reconnect with expired token | `/me` precedes replay; queue retained, Needs login visible on mobile | Browser + APK / P1 |
| O10 | Kill during entity/outbox write and cache refresh | Atomic old/new state; no acknowledged loss | Storage integration/device / P1 |
| O11 | Large summary and late-batch DB failure | Correct durable receipts and recoverable partial outcome | PostgreSQL / P1 |
| O12 | Successful sync while viewing local summary | Local ID resolves; official target/history replace preview | Browser / P1 |
| O13 | Backend returns 503 while internet stays available | Offline eligible user remains unlockable; retry eventually runs | Browser / P2 |
| O14 | IndexedDB unavailable/quota/corrupt/upgrade blocked | Honest persistence error, no false Saved/Synced | Storage integration / P2 |
| O15 | Two tabs/manual retry and online event overlap | Single logical replay; concurrent server requests idempotent | Browser + DB / P2 |
| O16 | Service worker update then offline reload/deep link | Correct shell and hashed assets, no stale missing bundle | Production browser build / P2 |
| O17 | Offline custom routine followed by start | Template mapping resolved before session creation | Full stack / P2 |
| O18 | Backend restarts without Wi-Fi reconnect | Retry occurs without relying solely on online event | Browser + APK / P2 |

Use an IndexedDB test implementation for fast transaction-path tests, but retain real-browser reload/crash tests. Playwright supports offline emulation; stopping/returning errors from the server is a separate scenario from setting the browser offline. See [Playwright emulation](https://playwright.dev/docs/emulation#offline).

## 6. AI And Progression Tests

| ID | Scenario | Assertion |
|---|---|---|
| A01 | Baseline DELOAD or REDUCE_LOAD; choose any valid candidate | No candidate restores forbidden workload/load |
| A02 | Confidence 0.649/0.650/1/>1/NaN; missing output | Boundary accepted only by defined finite [0,1] policy |
| A03 | Unknown, mismatched, duplicate, missing/null exercise selections | Deterministic documented fallback; no NPE or partial unsafe result |
| A04 | Provider slow/error/unavailable/malformed JSON | Completion saved once, correct source, total latency and resources bounded |
| A05 | Disabled AI | Golden deterministic outputs unchanged; no provider call |
| A06 | User A/B histories and constraints | A's context contains only A's data plus app-owned catalog |
| A07 | Notes contain prompt injection or medical phrases | Notes treated as untrusted data; selection bounds always enforced |
| A08 | Decision audit exists, advice still processing | True pending status, polling ends only on advice terminal state |
| A09 | Restart after commit before advice runs | Durable job eventually completes or records terminal failure |

Additional deterministic property tests: targets remain positive and unit-consistent; high stress/load fallback cannot generate a forbidden increase; adding a failure cannot accidentally improve classification under otherwise identical inputs; each exercise output belongs to the session; overall classification uses the intended limiting risk; cooldown/date boundaries use an injected Clock. Define valid domain exceptions explicitly rather than assuming every intuitive monotonic property is correct.

Provider quality evaluations should use a fixed, anonymized or synthetic corpus: novice/advanced, limited equipment, time constraints, repeated fatigue, weighted fallback, time holds, mixed routines, and sparse history. Record structured-output success, invalid selection, fallback/timeout rate, latency, human-rated usefulness and unsafe suggestion rate. A live model test must not be a nondeterministic merge gate; use stub/contract tests on PRs and controlled provider evaluations separately.

## 7. Mutation Testing Plan

Mutate these behaviors first:

- Confidence comparison and threshold boundaries in the AI resolver.
- Candidate membership, exercise match, and deload eligibility predicates.
- Classifier ratio/drop-off/cooldown boundaries and decision precedence.
- Owner checks, token rejection handling and PIN lockout comparisons.
- APPLIED versus FAILED/CONFLICT receipt handling and removal predicates.
- Replay ordering/mapping lookups, unit conversion, recovery windows.

Examples of must-kill mutants: replace `<0.65` with `<=0.65`; remove current-user filtering; delete the `/me` preflight; mark a failed receipt duplicate; remove dependency ordering; change deload minus-one into plus-one; change FIVE failed PIN attempts to SIX.

Run a narrow selected-package suite on changes, then broaden nightly once runtime is known. Prefer assertion improvements and domain fixtures over testing implementation details. A survived mutation in a safety/ownership/data-loss condition blocks release even if the global score passes.

## 8. Architecture Tests

Use ArchUnit for executable dependency rules; it supports package/layer/cycle constraints. These rules are proposed and may expose current violations, which should be baselined explicitly rather than hidden. See [ArchUnit guide](https://www.archunit.org/userguide/html/000_Index.html).

| Proposed rule | Why | Current caveat |
|---|---|---|
| Controllers cannot access repositories directly | Preserve use-case boundaries | Inspect/baseline before enforcing |
| Controller public responses cannot expose JPA entities | Stable API contract | DTOs already widely used |
| Only coach adapter may depend on Spring AI classes | Provider isolation | Suitable current boundary |
| Pure progression policy cannot call network/provider APIs | Deterministic safety floor | Engine currently reads history repositories; first extract context/port rather than banning all persistence immediately |
| Domain services cannot depend on web controllers | Directional dependencies | Enforce on new changes |
| User-owned access must pass a scoped application API | Privacy | Dependency checks alone cannot prove row ownership; integration tests required |
| Feature packages should not introduce new cycles | Maintainability | Measure existing cycles, then ratchet |
| Production config must not enable auth bypass | Deploy safety | Add configuration/startup test, not only class dependency checks |

Frontend rules: feature UI goes through its data layer; localStorage/IndexedDB writes confined to approved persistence/auth modules; account-scoped query keys; shared API DTO contracts validated by fixtures/schema. Existing exceptions in workout UI should be migrated deliberately.

## 9. Other Missing Test Categories

| Category | Specific cases |
|---|---|
| API/contract | Request validation through sync as well as direct controllers; missing/oversized batch fields; frontend/backend enum/schema compatibility |
| Security | All endpoints unauthenticated/non-admin/wrong owner; JWT tamper/expiry; disabled accounts; preflight PUT; production bypass guard; local account isolation |
| Database | Clean migrations and upgrades from earlier versions; real constraints/indexes; concurrent start/log/finish; large audit payload; rollback semantics |
| Metrics | Reps vs seconds vs load; empty history; timezones/current streak; bounded recovery window; skipped-set adherence semantics |
| Timer/UI | Last set no-rest through actual interaction; pause/resume/background; duplicate clicks; real navigation on finish; request errors |
| Visual/accessibility | 320/360/390/768 widths, text zoom, long names, TalkBack labels/focus, contrast, keyboard access, reachable sync actions |
| Performance | Large histories, query counts, bootstrap payload size, concurrent slow AI, queue batches, long offline sessions |
| Resilience | Backend/DB/provider failures, HTTP 503, lost acknowledgements, mobile process death, disk quota, service-worker update |
| Android | Actual install/update with retained data, cold start/PIN WebCrypto, airplane mode, screen lock/background timer, LAN/TLS connectivity |
| Operations | Backup/restore, migration rollback/recovery procedure, health/readiness behavior, log redaction, signed artifact verification |
| Supply chain | Dependency and secret scanning with triage; do not equate a clean scan with application security |

## 10. Test-Driven Fix Order

For each finding: add a failing externally observable regression, implement the smallest coherent fix, prove failure/retry behavior, and retain it in CI.

1. F01-F06: account isolation, real queue ordering, mapping, successful/failed receipt distinction, PostgreSQL boundaries and atomic storage.
2. F08/F09: candidate safety and CORS; tests should demonstrate concrete harmful target/configuration cases.
3. F07/F10/F11: full browser/phone offline journey, lifecycle and mobile recovery.
4. F12-F14: bounded AI resources/job status and accurate metrics.
5. F15/F16: release security, coverage/mutation/architecture gates and documentation alignment.

Do not start by chasing a global coverage percentage. First make the tests expose the data-loss and unsafe-decision cases already visible in source.

## 11. CI And Release Gates

Current CI runs Maven tests, frontend typecheck/tests/build, and Android debug assembly. Push triggers cover main/master; pull requests run CI. It does not publish coverage, execute E2E or install/test the APK.

Proposed PR lane: pinned Java/Node, typecheck, unit/integration tests, real PostgreSQL critical tests, coverage artifact/diff gate, architecture rules, contract checks, a short browser offline replay/isolation flow, and Android assembly.

Proposed nightly lane: broader mutation tests, fault-injection/restart matrix, long-history/query-budget tests, visual/accessibility checks, controlled AI evaluations, and dependency scan.

Proposed APK release gate: same reviewed commit and known backend URL/environment; all P1 findings closed with regression tests; PostgreSQL migration test actually executed; clean install plus update retaining queued data; online finish and full offline/reconnect journey on emulator and physical phone; verified checksum/version/signature for the artifact. Debug builds remain development artifacts.

## 12. Acceptance Evidence To Keep

Store a release checklist referencing commit, runtime/device/browser versions, test reports, coverage and mutation reports, failing-then-fixed regression IDs, screenshots/traces for offline recovery, and known limitations. Record skipped tests explicitly. Never count a mocked service test as a real database/device result or a CSS-class assertion as proof of no overlap.
