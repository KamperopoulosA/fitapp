# Offline Custom Routines and Workout Verification

Verification date: 2026-10-01. Scope: existing-account offline workout usage,
especially creating a custom routine while the backend is unreachable.
This is a targeted implementation and verification report, not a claim that
every offline feature or every Android device has been certified.

## What Was Broken

1. Normal-account custom routine creation used an online POST. The local fallback
   was restricted to trusted development mode, so a real user saw a network error.
2. React Query's default network behavior paused offline mutations before their
   local persistence code could run.
3. Replacing a cached catalog could remove unsynchronized drafts. An added
   concurrency regression also reproduced a refresh/save race.
4. IndexedDB returns records by key, not mutation creation order. Replaying that
   order could finish a workout before starting it. Durable and legacy queues
   also needed merging rather than choosing one of them.
5. Replay did not consistently resolve locally created routine, exercise, session
   and set-log identifiers. Set-log mapping must not overwrite session mapping.
6. A failed/conflicting server audit receipt was previously treated as a duplicate
   on retry. The client could discard an unapplied operation. One transaction for
   an entire batch also made partial success unreliable after a caught exception.
7. Fresh-account bootstrap caught expected missing-target/session exceptions inside
   a shared transaction, producing an unexpected rollback and an HTTP 500.
8. A successful replay did not reliably replace a pending summary or refresh reads.
   Normal-account offline history also lacked the necessary cached/local fallback.
9. Sync failures within an HTTP-200 batch could still appear as successfully synced.
   The existing desktop sync control was not accessible at phone widths.
10. Synced bodyweight results displayed `+nullkg` for absent load.

## Implemented Behavior

### Local Creation and Persistence

- Custom routine creation saves a draft and `CREATE_TEMPLATE` outbox entry in one
  IndexedDB transaction, including when the device reports it is online.
- The form completes after local commit; official server creation happens through
  idempotent sync. A missing IndexedDB implementation produces a save error, not a
  misleading success based only on volatile memory.
- Pending drafts survive catalog refresh and reload. Snapshot merging locks both
  template and mutation stores so a concurrent local save cannot be overwritten.
- Reads resolve a local routine before requiring the network.
- React Query permits local-aware reads/mutations while offline. API requests fail
  fast when the browser explicitly reports no network.
- Workout writes still use the existing localStorage compatibility layer alongside
  IndexedDB. This change does not claim to have eliminated all legacy storage.

### Reconnect and Replay

- Flush outstanding durable writes; merge legacy and IndexedDB mutations by ID.
- Order routine creation before dependent workouts, then start/log/edit/finish
  within each session. Preserve successful mappings across retries.
- Validate `/me` before sending queued writes. A 401 blocks replay without deleting
  queued operations.
- Commit each server mutation and its successful receipt atomically in a separate
  transaction. Record failure after rollback; allow the same failed mutation to
  retry after the underlying conflict is resolved.
- Return mappings again for duplicate successful receipts, covering lost responses.
- Validate sync DTOs and store receipt JSON as PostgreSQL `text` via migration V10.
- Remove only successful or duplicate-success mutations. Retain failed/conflicting
  ones and show their status. Timer retries pause on Conflict and Needs login;
  explicit retry remains available.
- Cache official completion responses, resolve local summary IDs to server IDs,
  invalidate query data after successful replay, and merge pending offline history.
- Show sync status/retry on mobile. A pending routine is not evidence that the
  server has accepted it yet; invalid server data remains queued with an error.

## Automated Coverage

Final results for this pass:

- Frontend: 19 test files, 42 tests passed.
- Backend: 64 tests discovered, 63 passed, 1 PostgreSQL migration test skipped
  because Docker was unavailable; zero failures/errors.
- Playwright: all 3 workflows passed against the real H2-backed HTTP application.
- TypeScript typecheck, normal production web build, and `git diff --check` passed.
- No new APK was assembled or installed during this pass.

| Layer | Verified behavior |
| --- | --- |
| IndexedDB/API tests | Draft plus outbox persistence, reload, offline reads, repeated snapshots, unavailable storage, concurrent refresh/save |
| Queue tests | Dependency ordering despite reversed IDs, failed-result retention, empty-queue bootstrap error handling, `/me` before writes, 401 queue preservation |
| Spring/H2 integration | Custom routine -> start -> two logs -> edit -> finish, correct ID mappings, duplicate replay, successful prefix commit, retry after conflict resolution, payload validation, large receipt, fresh bootstrap |
| Browser 390px, offline | Online login/PIN setup, cached app-shell restart, local routine creation, reload, start, log/reload/re-log, finish without final rest, pending summary, offline history, reconnect, official summary |
| Browser 1280px, offline | Same complete workflow at desktop width |
| Browser 390px, backend outage | Same workflow with API requests refused while `navigator.onLine` stays true, followed by manual retry |

Browser assertions check one official session with the expected 16 total reps,
pending-state removal, no routine-page horizontal overflow, no uncaught JavaScript
errors and no `nullkg` result text. Pending and synced screenshots are captured.
The backend integration test separately verifies a true `UPDATE_SET` replay and
exactly two final set results with 17 reps after editing one set to nine reps.

### Test Infrastructure

- Playwright runs Chromium against a real Spring HTTP server using an isolated
  in-memory H2 database, test profile and real register/login authentication.
- Test servers use ports 8082 and 5175, with reuse disabled. No development account
  or production database is used by the browser suite.
- The E2E web bundle is written to `.offline-e2e-dist`, not the APK's normal `dist`.
- Vitest uses `fake-indexeddb` for durable-store semantics; it does not substitute
  a plain JavaScript map in the new persistence tests.
- Spring sync tests use real transaction boundaries rather than only mocked service
  calls. Their database is isolated from other test classes' fixtures.

## Reproduce on Windows

Prerequisites: repository dependencies installed, JDK/Maven wrapper requirements
satisfied, Chromium installed for Playwright, ports 8082 and 5175 free.

```powershell
cd C:\Users\anast\OneDrive\Desktop\fitapp\frontend-coach
npm ci
npx playwright install chromium
npm run typecheck
npm test
npm run build
npm run test:offline:e2e
```

```powershell
cd C:\Users\anast\OneDrive\Desktop\fitapp\backend-coach
.\mvnw.cmd '-DargLine=-Dnet.bytebuddy.experimental=true' test
```

Playwright starts and stops its own servers. Artifacts are under
`frontend-coach/test-results/`; failures retain a trace and screenshot.
Docker is not required for the H2 browser suite, but is required for the existing
PostgreSQL Testcontainers migration test.

## Real Phone Acceptance Checklist

1. Rebuild and install a debug APK containing these changes, using the reachable
   LAN backend URL, not `localhost:8082` or the emulator-only `10.0.2.2` address.
   Do not uninstall or clear application data while unsynced workouts exist.
2. Start the updated backend so Flyway applies V10. Login online, configure PIN,
   wait for Synced, then inspect routines so cached content is available.
3. Enable airplane mode. Force-close and reopen the app; unlock with the PIN.
4. Create a named custom routine with two sets. Reopen the app and confirm the
   routine remains. Start it, log both sets and finish. No rest should follow the
   final set; the summary should say Pending official sync.
5. Reopen again while offline. Check the pending summary and History.
6. Reconnect and wait for sync or tap Sync Center. Confirm Synced, one official
   history entry, correct reps, and an official next target.
7. Repeat with Wi-Fi enabled but the backend stopped. Restart the backend and retry.
8. Separately exercise an expired token: queued data must remain and reauthentication
   must be required before replay. Do not switch to a different account for this
   acceptance run until account-scoped storage is implemented.

## Limits and Remaining Work

- No physical Android or emulator runtime test was executed in this pass. Browser
  reload is not equivalent to Android process death, storage eviction or OS upgrade.
- PostgreSQL/Flyway validation requires Docker. H2 tests use Hibernate create/drop
  and cannot certify the migration. V10 must run before testing sync on the real DB.
- Existing local caches and queues are not comprehensively account-partitioned.
  Multi-account device use remains a security/data-isolation priority; the tested
  scenario is a single previously authenticated account.
- Multi-tab replay, simultaneous devices, interrupted database upgrades, quota-full
  errors, multi-day queues, storage eviction, and network flapping need additional
  fault-injection and device coverage.
- Full offline edit/delete of existing routines, every exercise detail/history
  view and every profile/AI view are not certified by these tests.
- No offline LLM inference is added. Local pending summaries remain previews;
  authoritative progression is generated by the server after sync.
- No coverage percentage or mutation score is claimed by this report. These are
  behavioral regression tests, not an exhaustive test of every code path.
