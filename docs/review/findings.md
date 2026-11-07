# Prioritized Findings Register

Source references are relative to repository root. These are review findings, not fixes made by this assessment. P1 means address before relying on offline/AI operation; P2 means material correctness, reliability or maintainability improvement. Direct code evidence is distinguished from runtime risks that need integration reproduction.

## F01 - P1: Offline Data And Replay Are Not Account-Scoped

Evidence: `frontend-coach/src/shared/offline/offlineDb.ts:13` uses one database, generic keys and ownerless mutation records. `offlineSessions.ts`/`workoutQueue.ts` use shared localStorage keys. `AuthProvider.tsx:207` signs out without partitioning that data; `syncOfflineQueue.ts:54` validates whichever account is currently logged in. Query keys also omit account identity.

Scenario: A queues a profile update or workout start, signs out, then B logs in. Queued work remains available for replay under B's token. A valid `/me` proves B's identity, not ownership of the pending mutation. Cached A data can also survive account changes.

Fix: immutable owner on all local records/outbox entries; account-specific reads/query keys; replay only current owner's work; preserve other owners' queue in a locked partition. Test A/B/A switches with failed network and app restart. Direct design defect; no live cross-account experiment performed.

## F02 - P1: IndexedDB Replay Does Not Preserve Dependencies

Evidence: `offlineDb.ts` stores mutations keyed by clientMutationId and uses object-store `getAll`; `syncOfflineQueue.ts:90` returns them unsorted. IDs include operation prefixes/random UUIDs rather than an ordered sequence. Backend `SyncService.apply` processes input order.

A completion or set mutation can precede session creation in IndexedDB key order. The memory Map fallback used by tests instead preserves insertion order, masking the problem.

Fix: explicit sequence/dependency graph; order start before sets before completion, with causal ordering for edits and profile/template operations. Test the actual IndexedDB path with deliberately reverse-sorting IDs. Direct missing ordering guarantee.

## F03 - P1: LOG_SET Overwrites The Session ID Mapping

Evidence: `workoutQueue.ts:64` uses localSessionId as localEntityId. `SyncService.java:145-149` resolves that key as a session ID then maps the same key to the new set-log ID.

Even a correctly ordered START -> LOG -> LOG -> COMPLETE batch can corrupt its session mapping after the first log. Subsequent operations resolve a set-log UUID where a session UUID is needed. UPDATE_SET additionally parses its body setLogId without local-ID mapping.

Fix: distinct local session ID, local set-log ID and parent reference; resolve both session and edited-log identifiers by type. Test a full multi-set batch and offline edit. Direct code defect.

## F04 - P1: Retried Failures/Conflicts Can Be Silently Removed

Evidence: `SyncService.java:96-98` returns DUPLICATE for any audit entry, including FAILED/CONFLICT. `syncOfflineQueue.ts:63` removes every DUPLICATE mutation.

First replay records a conflict and retains client data; retry then calls it a duplicate even though it never applied, and the client deletes it. Successful duplicate starts also do not re-emit mappings, so a committed request whose response was lost cannot reliably restore dependencies.

Fix: distinguish applied receipt from failed attempt; replay/reject conflicts explicitly, include original receipt/mappings for successful duplicates, bind ID to payload/operation. Test response loss and retry after conflict resolution. Direct code defect.

## F05 - P1: Batch Transaction And Audit Size Threaten Replay

Evidence: `SyncService.apply` wraps the whole batch in `@Transactional` and catches exceptions from transactional downstream services. Migration `V9__ai_decision_sync_audit.sql` limits response_json to 4096 characters, but full session/summary DTOs are serialized into it.

Risks: a joined transactional service marks the transaction rollback-only before the outer catch; a flush-time constraint/size error occurs after a nominal APPLIED result was constructed. The batch may roll back successful prior items and audit records rather than return a durable partial result. Large planned sessions can exceed the response column.

Fix: design explicit per-mutation transaction boundaries and compact receipts or JSONB/TEXT; use PostgreSQL tests with conflicts, oversized summaries, deferred flush and concurrent duplicates. These are concrete runtime risks; the current mocked SyncService tests do not reproduce transaction interception or PostgreSQL limits.

## F06 - P1: Local Acknowledgement Is Not An Atomic Durable Commit

Evidence: `workoutQueue.ts:44` does not await the IndexedDB write. `offlineDb.ts:163` clears a store before multiple independent puts. Its write helper resolves on request success, not transaction completion. Workout entities live separately in localStorage.

Process death/storage errors can leave entity and queue inconsistent; a partial durable queue suppresses remaining legacy events. Fix with one account-scoped entity/outbox transaction and commit/error handling. Test quota failure, abort after request success, reload between writes, and storage migration. Direct atomicity gap, runtime loss scenarios need device/browser reproduction.

## F07 - P2: Sync Can Say Synced With Failed Work, And UI Cannot Recover On Mobile

Evidence: `syncOfflineQueue.ts:68-73` checks only conflicts before emitting Synced, ignoring FAILED results; empty-queue bootstrap is outside try/catch. There is no timed backoff. `AppLayout.tsx` places the only Sync Center in a desktop-only container.

Backend recovery on the same Wi-Fi does not necessarily emit an online event. Mobile users then lack the manual retry button. Queue count/meta are refreshed on queue events, not every terminal sync update, which also deserves testing.

Fix: derive status from queue plus each result, persist terminal errors, accessible mobile sync view, retry/backoff, and guarded single-flight execution. Test HTTP 200 containing FAILED, 401, no-queue bootstrap failure, and server recovery without network change.

## F08 - P1: AI Conservative Candidate Can Undo A Required Deload

Evidence: `ProgressionAiDecisionEnhancer.java:236-248` uses the original planned target for conservativeCandidate even when baseline decision is DELOAD; REDUCE_LOAD becomes REPEAT. The deterministic `TargetGenerator` instead lowers the prescribed target.

Example: planned 20x8, baseline deload 20x7, model selects conservative -> 20x8 with a DELOAD label. Candidate identity/confidence checks accept it. Thus membership in the candidate set is not currently a sufficient safety invariant.

Fix: typed bounds, candidate generation from the safe baseline, monotonic safety checks for reps/load/time/variation, and no loss of required reduction. Test both DELOAD and REDUCE_LOAD. Direct code defect; no model invocation is needed to expose it.

## F09 - P1: CORS Omits PUT Required By Profile Save

Evidence: `backend-coach/src/main/java/com/densitycoach/config/SecurityConfig.java:25` allows GET/POST/PATCH/DELETE/OPTIONS but not PUT; profile controller and frontend use PUT.

A direct cross-origin WebView profile save can fail preflight while same-origin Vite-proxied development works. The generic fetch failure can misleadingly queue it as offline work.

Fix: allow intended PUT and test real Origin/Access-Control-Request-Method preflight from the Capacitor origin and a disallowed origin. Direct configuration defect.

## F10 - P2: Offline Read Coverage And Summary Reconciliation Are Incomplete

Evidence: normal `historyApi.ts` lacks cached history/timeline fallback; `templatesApi.ts` normal-account creation is network-only. `sessions/api/sessionsApi.ts` never resolves local IDs through idMap. `SyncService.changes` ignores since.

After successful replay, a previously local summary route can request `/sessions/local-.../summary`, and canonical server results are not merged into all client stores. Offline profile/catalog support does not prove full app offline support.

Fix: define per-screen cache contract, reconcile returned entities/IDs/routes, support local routine writes or clearly disallow them, implement real changes or retain documented snapshot refresh. Test reload before/after sync and navigate back to history/summary.

## F11 - P2: Temporary HTTP Failure Can Still Destroy Offline Eligibility

Evidence: `AuthProvider.tsx:101-125` preserves auth only for NetworkError; a 503 goes to clearAuthSession. `client.ts` has no default deadline, so unreachable hosts may delay PIN entry until platform timeout.

Fix: distinguish explicit authentication rejection from temporary server failure; retain cached eligibility for defined availability errors; bounded request timeout and explicit offline state. PIN remains a local UI gate, not storage encryption. Test network error, timeout, 429, 500/503, 401 and malformed responses separately.

## F12 - P2: AI Timeout Does Not Stop Work Or Bound Total Completion

Evidence: `ProgressionAiDecisionEnhancer.java:78` launches common-pool work then times out waiting; it does not cancel or impose a provider deadline. Context creation occurs before the wait. Both completion and async advice hold transactions around external calls.

Fix: managed executor, concurrency limits, provider deadlines and effective cancellation/abandonment, shorter transactions, metrics. Test many slow requests and confirm pending provider work/connections remain bounded. Direct resource-management gap; saturation has not been load-tested.

## F13 - P2: Decision Audit Masks Advice-Generation Lifecycle

Evidence: `SessionService.java:197` saves a decision audit before enqueueing advice. `CoachService.java:75-78` uses any latest advice-table record; PENDING is only returned when no record exists. The frontend polls only PENDING.

The synchronous record can prevent polling while richer async advice is still running. The async event is not durable across restart. Provider/model labels can also be taken from model output rather than trusted configuration.

Fix: separate record type/job state, durable pending/job/outbox, bounded terminal status, configured provenance. Test actual complete -> coach -> async-complete sequence, not only manually empty repositories.

## F14 - P2: Progress Metrics Mix Units And Time Windows

Evidence: `ProgressService.java:41-45` sums completedValue across units and labels it reps. `recoveryFlag` uses all-time failed/skipped counts with a recent-RPE check. `streakDays` starts at latest recorded date regardless of today. `completedSessions` loads all completed history unpaged.

Seconds from holds inflate rep volume; six historic failures can keep recovery flagged indefinitely; stale streaks look current. Fix unit-aware aggregates, explicit metric definitions/time windows/timezone and database projections/pagination. Test mixed units, old failures, calendar gaps, timezone boundaries and long histories.

## F15 - P2: Security/Release Hardening Is Incomplete

Evidence: `JwtService` manually builds/parses JWT JSON, uses a 30-day token and string signature comparison; Android's base network config permits cleartext. Session ownership lookup allows null owner. No application-level rate limit or native secure token store was found.

Proposed: maintained JWT implementation, expiry/revocation policy, strict ownership migration, debug-only cleartext, secure mobile storage and release threat model. Test token mutation/expiry/disabled account/password-reset behavior and all user-owned APIs. These are hardening needs and conditional risks, not a claim of a demonstrated remote compromise.

## F16 - P2: Verification And Documentation Overstate Readiness

No coverage report/gate, mutation suite, architecture suite, browser E2E runner or meaningful native workflow suite is configured. `offlineDb.test.ts` tests memory fallback in jsdom, not disk persistence. Layout tests check CSS strings; `ActiveSessionPage.test.tsx` tests a queue helper, not finish navigation. README still describes AI as explanation-only and uses the wrong Compose host DB port.

Fix: implement the test plan, update setup/architecture docs, and make release evidence mandatory. A green test count is useful but cannot substitute for behavior coverage.
