# Business Requirements Document

Status: as-built assessment plus proposed acceptance requirements, 2026-09-19.

## 1. Product Purpose

Density Coach is a private calisthenics and density-training tracker. Its value is the complete feedback loop: select appropriate work, record what actually happened, assess the result, and propose the next training target with an explanation. Android users must be able to train when the backend or internet is unavailable after initial setup.

The business differentiator is not generic AI chat. It is structured workout history combined with deterministic progression and constrained personalization. Losing a workout, displaying someone else's cached history, or recommending more work during a required deload undermines that value directly.

## 2. Actors

| Actor | Need | Current support |
|---|---|---|
| Registered athlete | Track private workouts and understand the next target | Implemented online; offline reliability partial |
| Returning offline athlete | Unlock cached account, train, synchronize later | PIN gate and local workout paths implemented; replay defects remain |
| Administrator | Inspect users/activity, disable/delete accounts, reset passwords, audit actions | Implemented backend and Admin UI |
| Operator | Deploy, configure DB/AI, diagnose failures, restore service | Compose, Caddy, Actuator, scripts, and runbooks exist; recovery evidence limited |
| AI provider | Select a supplied candidate and return structured explanations | Optional external dependency, not the owner of account or workout data |

No implemented business requirement for public feeds, leaderboards, payments, nutrition, wearables, or social sharing was found. Biometric unlock remains future work.

## 3. Scope And Delivery Status

| ID | Requirement | Status | Acceptance needed |
|---|---|---|---|
| BR-01 | Authenticate and isolate each athlete | Online accounts implemented; local isolation gap | Two accounts on one device cannot share cached data or queued writes |
| BR-02 | Select and customize routines | Catalog, metadata, custom creation and server CRUD exist | Create/edit/delete ownership; offline routine behavior explicitly supported or unavailable |
| BR-03 | Log complete/failed/skipped sets and load/variation | Implemented | Retry/edits produce exactly one logical result per planned set |
| BR-04 | Finish without losing work | Online completion and pending local summary implemented | Crash/retry/offline replay produces one official summary and target |
| BR-05 | Generate understandable progression | Deterministic engine and per-exercise outputs implemented | Approved scenario corpus and boundary tests |
| BR-06 | Personalize with AI safely | Bounded candidate selection and audits implemented | Every candidate preserves safety constraints; provider failure cannot lose completion |
| BR-07 | Complete a workout offline after first login | Partially implemented | Offline restart/start/edit/finish/restart/reconnect verified in real storage and APK |
| BR-08 | Explain synchronization status | Status/retry widget implemented, hidden on mobile | Mobile-visible queue and errors; no false Synced status |
| BR-09 | View useful history/progress | Online views implemented | Unit-correct metrics and cached read support |
| BR-10 | Support administration | Implemented | Role/ownership tests, audit completeness, deletion semantics |
| BR-11 | Distribute Android app | Capacitor project/debug build pipeline implemented | Versioned signed release and real-device release verification remain separate gates |

## 4. Business Rules

Current rules:

- Initial registration/login requires the backend. Offline PIN does not create an account or validate a password with the server.
- A PIN is set after successful online authentication; it accepts 4-8 digits. Five wrong attempts trigger a five-minute lockout.
- Logout removes the PIN configuration. Reinstall/clear-app-data cannot be assumed to preserve local unsynchronized work.
- The service intends one active session per user; a new start conflict resumes the existing session in the frontend.
- Session completion can occur with no logs; existing tests explicitly support this. Decide whether this is desired product behavior before changing it.
- Completed set logs must meet or exceed the planned target; failed/skipped statuses represent other outcomes.
- Offline summaries are repeat-target previews, not a local port of the full backend progression algorithm.
- AI selects supplied candidates. Its decision confidence threshold is 0.65; advice generation uses a separate 0.60 threshold.
- Asynchronous advice must not change a saved official target.

Required business invariants not yet fully protected:

- Successful local acknowledgement means durable persistence, including after process death.
- Queued writes retain their original account ownership across logout, token expiry, and account switching.
- Retrying a failed/conflicted mutation must never imply it previously succeeded.
- A deload candidate cannot increase the workload relative to the prescribed safe target.
- Sync success means all eligible writes were acknowledged and local/server references reconciled.
- Recovery and volume indicators must reflect defined time windows and compatible units.

## 5. Proposed Success Measures

These are proposed targets, not observed production measurements.

| Measure | Proposed acceptance |
|---|---|
| Workout preservation | Zero acknowledged-log loss across the agreed crash/offline test matrix |
| Sync convergence | Every acknowledged workout has one server session, one logical set result per set, one official target |
| Isolation | Zero cross-account cache reads, replay, or API access in automated adversarial tests |
| Local responsiveness | Local persistence/feedback p95 below 200 ms on the agreed reference phone |
| Finish responsiveness | AI wait bounded by configuration; measure end-to-end p95 separately from AI-only timeout |
| AI safety | All candidate-floor invariants pass, including deload/load/time/variation cases |
| Usability | Core controls usable at 320/360/390 CSS-pixel widths and enlarged text |
| Recovery | Queue survives reconnect, 401, app kill, duplicate request, and lost response |

Do not claim an uptime/SLA, number of supported users, or production latency without load and operational measurements.

## 6. Delivery Order

1. Protect data and safety: account partitioning, replay ordering/mappings, correct idempotency, transaction semantics, AI floor, CORS.
2. Finish the experience: mobile sync management, server-summary replacement, cached history, honest pending/error states.
3. Establish release evidence: PostgreSQL integration, browser and device offline tests, coverage reporting, mutation and architecture gates.
4. Improve coaching quality: structured performance history, evaluated candidate choices, accurate audit provenance, durable advice jobs.
5. Expand only after stability: biometric unlock, richer routines, onboarding, and additional progress visualizations.

## 7. Open Product Decisions

- Does signing out lock unsynced data for its owner, or offer explicit export/removal? Silent deletion is not acceptable.
- How long may offline unlock remain available without server revalidation? What happens after an account is disabled remotely?
- Is adherence attendance, successful sets, or merely logged sets? Current code measures the last of these.
- Is a streak current or historical? Current implementation counts backward from the latest training date even if it is old.
- Which non-workout screens must work offline, and how much history must be retained?
- Should a required deload permit only baseline/easier candidates? Recommended answer: yes.
- What information may be sent to a hosted model? Current context includes profile constraints and workout notes.
- Who approves progression rules and validates coaching quality? Engineering tests do not establish training effectiveness.

## 8. Traceability

BR-01/07/08 map to FSD authentication/offline flows, TDD storage design, findings F01-F07, and tests O01-O12. BR-05/06 map to the AI design, F08/F12/F13, and tests A01-A09. BR-09 maps to F14 and metric tests. BR-11 maps to the Android release and operational gates in the testing strategy.
