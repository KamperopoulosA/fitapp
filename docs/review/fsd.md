# Functional Specification Document

Status: current working-tree behavior, with gaps explicitly identified. Paths are relative to repository root.

## 1. Navigation And Screen Inventory

`frontend-coach/src/app/router.tsx` defines the following application routes. `AuthGate` wraps the router; login is a gate rather than a standalone routed form.

| Route | Function | Implementation notes |
|---|---|---|
| `/today` | Training entry point and next target | Uses backend/query data; cached next-target support exists |
| `/log` | Session entry/resume | Separate navigation item |
| `/routines`, `/templates` | Routine catalog and custom creation | Shared TemplatesPage; 409 start resumes active session |
| `/sessions/new?sessionId=...` | Timer and set logging | Local/remote sessions, quick inputs, complete/fail/skip, finish |
| `/sessions/summary?sessionId=...` | Results and next target | Supports queued local preview; post-sync local ID resolution incomplete |
| `/exercises` | Filterable exercise catalog and skill tracks | Wrapping classes exist; tests inspect markup, not rendered geometry |
| `/exercises/:exerciseId` | Exercise detail | Metadata/instructions/history-related queries |
| `/progress` | Volume, sets, adherence, streak, recovery | Backend-owned metrics; unit/window issues remain |
| `/coach` | Coach insight and training profile | Pending-only polling; profile updates use PUT |
| `/history` | Recent sessions | Fetches first 20; normal-account offline fallback missing |
| `/history/exercises/:exerciseId` | Exercise history/trend | Backend reads |
| `/history/sessions/:sessionId/timeline` | Session timeline | Local fallback currently restricted to trusted dev mode |
| `/admin` | Users, sessions, account administration | Nav conditional on admin role; backend enforces admin authorization |

`AppLayout.tsx` implements desktop navigation and horizontally scrollable mobile tabs. Icons currently use letters, not an icon library. The Sync Center is a header button with status/count/last-sync information and retry, not a dedicated conflict-management screen. Its container uses `hidden ... md:flex`, so it is absent at mobile widths.

## 2. Authentication

Sources: `shared/auth/AuthProvider.tsx`, `AuthGate.tsx`, `offlineUnlock.ts`, `authStorage.ts`, and backend `auth/*`.

| Trigger | Current behavior |
|---|---|
| No token | Show login/register |
| Stored token, `/me` succeeds | Enter onlineAuthenticated; require PIN setup if absent |
| `/me` network failure, cached user and PIN | Enter offlineLocked; correct PIN enters offlineAuthenticated |
| `/me` network failure without PIN | needsLogin; no offline entry |
| `/me` 401 | Remove token/user/PIN; retain workout queue |
| Runtime API 401 | Auth-rejected event; syncBlockedNeedsLogin |
| `/me` other HTTP error, e.g. 503 | Clears auth; current availability defect |
| Sign out | Clears auth and PIN; workout storage remains |

PIN is a local UI unlock. It neither encrypts the workout database nor protects a raw bearer token from a compromised device/app origin. There is no biometric implementation or native secure credential store in the current dependencies.

Acceptance still needed: PIN lockout expiry/races, corrupted storage, cold WebView restart, 503 versus network failure, account switching, automatic relock policy, and reconnect state transitions. Reconnect validates `/me` before queued replay, but does not itself update AuthProvider to onlineAuthenticated.

## 3. Routines And Exercises

Server templates include categories, exercise blocks, timing, progression mode, folder/tags/level/equipment metadata. The backend exposes list/detail/create/update/delete. The frontend provides listing/filtering and a custom creation form; full server CRUD presence should not be read as a complete offline CRUD UI.

Template reads cache/fallback on NetworkError. Normal-account `createTemplate` is network-only; the local creation branch is trusted-dev-only. Sync understands CREATE_TEMPLATE but has no UPDATE_TEMPLATE operation. Therefore the earlier full offline custom-routine promise is not implemented end to end.

Exercise catalog endpoints provide metadata including movement family, muscles, equipment, modality, difficulty, skill order, and instructions. Tracks are structured catalog groupings, not a complete adaptive skill-training curriculum.

## 4. Workout Lifecycle

1. Select a template. Frontend sends a start request with a client request ID.
2. Backend checks for a prior request/active session and snapshots planned sets from the template.
3. On 409, the frontend retrieves and resumes the active session. On NetworkError, it creates a local session and queues start.
4. Log each planned set with reps/seconds, status, optional load/variation/bodyweight fallback. Existing logs can be updated.
5. The final logged set bypasses rest; the timer component can show the completed/ready state.
6. Finish collects RPE, joint stress, and energy. Online completion returns a summary and navigation uses the returned session ID.
7. Network failure queues completion and navigates to a local pending summary.
8. Reconnection attempts batch replay and refreshes bootstrap data.

Important limits:

- Workouts are mostly network-first with failure fallback, not consistently transactional local-first.
- UI pending/queued guards exist; backend completion is also sequentially idempotent. Concurrent requests still need a real-database test.
- A local summary is a simplified REPEAT preview with NORMAL/HARD classification, not a complete deterministic-engine execution.
- Saving a mapping during sync does not currently replace all local route/session/cache references.
- Notes are present in backend session/AI context, but the inspected completion API input in the frontend does not include a notes field.

## 5. Progression And Coach

The engine evaluates each exercise using planned/logged work, ratios, set drop-off, RPE, joint stress, energy, load fallback, recent results, progression mode/profile, and benchmark cooldown. It produces classifications and decisions such as REPEAT, PROGRESS, DELOAD, REDUCE_LOAD, or CHANGE_VARIATION. The overall result uses a limiting exercise while preserving individual targets.

The AI enhancer supplies baseline/conservative/progressive candidates and asks a configured Spring AI model to select candidate IDs. Accepted choices produce an AI_ENHANCED official target. Timeout/rejection/error retain a baseline target and record a source. This is actual decision participation, not narration only.

After commit, a separate asynchronous advice request produces personalized explanation/cues/risk flags. It must not modify the target. The UI distinguishes PENDING, GENERATED, REJECTED, ERROR, DISABLED, and FALLBACK, but the decision audit and advice share storage; the latest-record lookup can make pending status disappear before richer advice is ready.

## 6. Offline Functional Contract

| Capability | Current status |
|---|---|
| Offline account registration | Not supported, intentionally |
| PIN unlock after successful online setup | Implemented in working tree |
| Cached templates/catalog/profile/progress | Read fallbacks exist in relevant APIs |
| Local start/log/finish and pending summary | Implemented components; durability/replay defects remain |
| Offline normal-user history/timeline | Incomplete despite bootstrap storing history |
| Offline profile edit | Queued mutation exists |
| Offline custom routine create/update | Incomplete for normal users |
| Ordered dependency replay | Not implemented reliably |
| Conflict retention on first attempt | Present; retry semantics can subsequently discard it |
| Manual mobile conflict resolution | Missing |
| Incremental sync | Endpoint exists but ignores cursor and returns bootstrap |
| Retry backoff/background worker | Not implemented; mount/online event/manual triggers only |
| Browser offline shell | Basic service worker; asset/update correctness unproven |
| Android offline shell | Bundled assets; data/credential behavior still needs device tests |

## 7. REST Inventory

All below are under `/api/v1`. Login/register and health are public; remaining routes require auth, and admin routes require ADMIN. Request/response Java records and frontend `shared/api/dtos.ts` form a manually maintained contract.

| Area | Methods and relative routes |
|---|---|
| Auth | POST `/auth/register`, `/auth/login`, `/auth/change-password`; GET `/auth/me` |
| Templates | GET/POST `/templates`; GET/PATCH/DELETE `/templates/{templateId}` |
| Sessions | POST/GET `/sessions`; GET `/sessions/active`, `/sessions/{sessionId}` |
| Logging | POST `/sessions/{sessionId}/sets`; PATCH `/sessions/{sessionId}/sets/{setLogId}` |
| Completion | POST `/sessions/{sessionId}/complete`, `/sessions/{sessionId}/cancel` |
| Results | GET `/sessions/{sessionId}/summary`, `/sessions/{sessionId}/timeline`, `/next-targets/latest` |
| Catalog/history | GET `/exercises`, `/exercises/{id}`, `/skills/tracks`, `/exercises/{exerciseId}/history`, `/exercises/{exerciseId}/trend` |
| Profile | GET/PUT `/profile/training` |
| Progress | GET `/progress/overview`, `/progress/exercises/{exerciseId}` |
| Coach | GET `/coach/today`, `/coach/sessions/{sessionId}` |
| Sync | GET `/sync/bootstrap`, `/sync/changes?since=...`; POST `/sync/mutations` |
| Admin reads | GET `/admin/overview`, `/admin/users`, `/admin/sessions/recent`, `/admin/audit-log` |
| Admin writes | PATCH/DELETE `/admin/users/{userId}`; POST `/admin/users/{userId}/reset-password` |

## 8. Error And State Acceptance

Proposed functional tests should assert what the athlete sees, not just that a helper returns data:

- Backend down: cached PIN unlock is available; registration explains connectivity requirement.
- Pending workout: summary clearly states unofficial preview; refresh/restart retains it.
- Expired token: queue remains tied to original user and no replay occurs until that user authenticates.
- Conflict: affected workout and reason are visible with a recovery path; retry cannot silently remove work.
- Sync complete: official server summary replaces preview, history updates, queued count becomes zero.
- AI rejected/timed out: target remains usable and explanation identifies fallback without displaying unsafe content as approved coaching.
- Long exercise names, errors, and status text: usable at narrow widths and enlarged font size; measured in a rendering browser/device.
