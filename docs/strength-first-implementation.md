# Strength-First Private Beta: Implementation And Release Gates

Status: implementation candidate, not production approval. Updated 2026-10-18.

Measured results and artifact fingerprint: [Verification](strength-first-verification.md).

## Product Contract

Today -> Train -> Strength or Timed workout -> Summary -> Next Target -> Progress.
Strength is not encoded as a special EMOM interval. Existing routines default to TIMED;
new strength routines explicitly select STRENGTH. No social, nutrition, payments, wearables,
unrestricted AI chat, offline registration or biometric implementation is included.

## Delivered Surface

| Area | Implemented | Remaining acceptance/work |
| --- | --- | --- |
| Domain | Mode, immutable prescription snapshots, warm-up/working/backoff roles, rep range/fixed/AMRAP/duration target dimensions, actual load/reps and optional RIR | Dedicated custom-exercise registry/editor; advanced per-set warm-up/backoff editor |
| Identity | Stable catalog IDs or `custom:{userId}:{id}`; equipment/grip/load semantics and measurement participate in comparison; no historical name matching | Ownership recovery for unowned legacy records; catalog taxonomy curation |
| Strength routines | Offline create/edit/duplicate/reorder, catalog search, working/warm-up counts, per-exercise rest | Exercise demonstration media with reviewed provenance and technique |
| Logger | Numeric table, previous values, edit/undo/skip/add set, remaining-set substitution, persistent rest deadline, no final rest, local pending summary | Physical Android keyboard/process-death/timer interruption acceptance |
| Progression | Double progression, fixed-reps/load, rep and hold/time rules, maintenance, incomplete-data repeat, controlled load reduction; original timed engine retained | Richer per-set rep-vector recommendations; strength skill-variation advancement; explicit strategy selection rules for advanced training methods |
| AI | Candidate IDs only, typed prescriptions, account-scoped comparable history and actual effort, finite confidence, timeout/error fallback, audit | Live provider capacity/deadline and prompt-injection evaluation; cancellation of a future cannot guarantee aborting provider HTTP work |
| Target use | Owned recommendation -> editable session draft; target ID and edited prescriptions captured in session snapshots | Dedicated UI showing original-to-user-edited target diff |
| Offline | Account-specific IndexedDB/local state/PIN, version-2 mutations, ordered replay, receipts, mapping reconstruction, visible retry/conflicts; original workout timestamps retained | Conflict-resolution choices beyond preserve/retry; explicit legacy export/import recovery; storage eviction/reinstall cannot guarantee retention |
| Progress | Server-owned working-set trends, heaviest external load, reps at same load, volume and longest holds; legacy timed progress retained | Reviewed density PR comparability for legacy data; estimated 1RM deliberately deferred |
| Personalization | Profile goal plus existing Coach profile for experience/equipment/constraints, timezone/units/theme, editable dated schedule, active-session priority | Dedicated guided onboarding; recurring schedule rules/version history and timezone-change policy |
| Engagement | Derived milestones, four-week goal with pauses, opt-in Android reminders/quiet hours implemented behind default-off build flag | Notification permission/timezone/rescheduling acceptance on device; retention experiment and privacy-reviewed product telemetry |

This is a working vertical slice across the roadmap, not a claim that all six phases
have passed their release gates. No retention improvement or four-of-five usability
result is inferred from automated tests.

## Domain And Persistence

`WorkoutTemplate` owns ordered `TemplateExercise` blocks. A block has a prescription:
identity, equipment, grip, load semantics, role, target kind, bounds, canonical kg,
available increment, rest seconds and strategy. `TrainingSession` copies these into
`PlannedSet`; `SetLog` points to that snapshot, not mutable routine rows.

Warm-ups are separate planned sets and never drive strength progression. RIR zero is
an effort signal, not a completion-status conversion. Backoff is represented separately
but not yet exposed as a full routine-authoring workflow. AMRAP is a target dimension;
this implementation does not claim a complete AMRAP-specific training algorithm.

Comparison key is deliberately strict:
`exerciseIdentity | equipment | grip | loadType | targetKind`. Names alone never merge
history. Delimiter-bearing identities/metadata are rejected. Fixed-rep and rep-range
history currently remain separate even though future reviewed rules may combine them.
Repetitions and seconds never share strength volume. Assistance is not external lifted
weight. kg is canonical; the logger converts display/input to lb when selected.

Flyway V11 adds mode/prescription/RIR/structured-target/provenance columns. V12 stores
user-owned settings with optimistic locking. Existing `owner_user_id` is reused;
unowned custom templates are hidden, not assigned to the next user. H2 schema tests
are useful but do not replace a PostgreSQL upgrade test with Flyway enabled.

## Deterministic Rules v1

- All required working sets must be observed at the saved load and reach the top of
  the range before increasing. Warm-ups, skipped/missing sets and bodyweight fallback
  cannot justify a strength increase.
- For external double/fixed progression, add exactly one available increment and use
  the lower rep bound next workout. Configured absolute bounds prevent overflow.
- Partial in-range performance repeats. When all working sets were observed and at
  least half fail/miss the minimum, reduce one external increment, never below zero.
- High RPE/joint stress or RIR zero blocks increases. Missing effort is not invented.
- Hold progression adds five seconds; explicit rep progression adds one repetition.
  Assistance and maintenance do not automatically increase external weight.
- This version recommends a common rep range, not a different target for every set.

The AI may keep baseline or select a supplied conservative candidate. A load-reduction
baseline cannot be overridden by selecting the older, heavier prescription. Declared
confidence is only one validation condition, not proof of safety. Async explanation
never rewrites completed sessions or official saved targets.

## APIs And Compatibility

Existing auth/session/template/sync routes remain. Templates use PATCH for edits.
Additive DTOs carry mode, prescriptions, warm-up count, RIR and optional timestamps.
Omitted mode retains legacy TIMED creation behavior; frontend strength creation is explicit.

- `POST /api/v1/sessions`: optional `nextTargetId`, `prescriptionOverrides`, `startedAt`.
  Ownership and unchanged comparison identity are checked server-side.
- `POST /api/v1/sessions/{id}/planned-sets`: append a same-identity set.
- `POST /api/v1/sessions/{id}/undo-set`: undo while active.
- `POST /api/v1/sessions/{id}/substitute`: replace only unlogged sets with a fresh block.
- `GET/PUT /api/v1/training/settings`: timezone, units, dated schedule, goal/preferences.
- `GET /api/v1/training/history`: comparable working-set previous values.
- `GET /api/v1/training/trends`: backend-owned trends and comparable records.
- `GET /api/v1/training/dashboard`: today's scheduled routine, weekly counts, adherence.
- `POST /api/v1/training/challenge`: JOIN/PAUSE/RESUME/LEAVE, optional feature only.

Outbox schema 2 adds owner identity. New operations include UPDATE_TEMPLATE,
UPDATE_SETTINGS, APPEND_SET, UNDO_SET and SUBSTITUTE_EXERCISE. Older server payloads
remain accepted with legacy defaults; newer schema versions are preserved as conflicts.
`/sync/changes` still refreshes a bootstrap snapshot, not a true change-log cursor.

## Offline And Security Invariants

Account A's IndexedDB, local sessions, outbox, mappings, preferences and PIN are not
visible to account B. Query clients are recreated on account changes. In-flight API
responses are rejected if the token changed, including during JSON decoding. A pending
training-profile edit is not overwritten by bootstrap refresh.

Reconnect validates `/me` before replay, checks mutation owners, then replays ordered
transactions. Receipts are scoped by user and mutation ID; a lost response reconstructs
the same mappings/results. Only acknowledged mutations are removed. 401 blocks upload
without clearing queued workouts. Conflict stops later dependent work and remains
visible for manual correction/retry; no automatic cancellation or data discard.

Explicit sign-out removes the active credential/unlock session; it does not erase that
account's workout queue. Login again online to regain access. PIN protects the app
unlock flow, not database encryption against a compromised device. Offline login
requires a previously cached account and PIN. Debug LAN HTTP is not production security.

Client-created timestamps preserve delayed workouts' original dates; implausibly future
times and completion before start are rejected. Schedule adherence counts distinct
completed sessions matching due date and routine in the user's timezone, not logging
completeness. Settings updates preserve past dated entries. Historical timezone edits
are a remaining policy decision; do not use these numbers as audited attendance data.

## Build And Verification

From backend-coach:

```powershell
.\mvnw.cmd -Pcoverage '-Dnet.bytebuddy.experimental=true' test
.\mvnw.cmd -Pmutation '-Dnet.bytebuddy.experimental=true' test-compile org.pitest:pitest-maven:mutationCoverage
```

From frontend-coach:

```powershell
npm.cmd run typecheck
npm.cmd run test:coverage
npm.cmd run test:offline:e2e
npm.cmd run android:apk -- http://192.168.1.20:8081
```

Use Java 21, Node 22+, Android SDK and reachable PostgreSQL. The APK script uses
Android Studio JBR when JAVA_HOME is absent, builds fresh web assets, runs Capacitor
sync and builds all Gradle projects into unique temporary directories outside OneDrive.
It copies the debug APK to the conventional output folder and prints JSON metadata.
Builds retain standard debug signing; uninstall/reinstall loses local data, so update
the existing installation when testing pending workouts.

Coverage: `backend-coach/target/site/jacoco/index.html`,
`frontend-coach/coverage/index.html`. PIT: `backend-coach/target/pit-reports/index.html`.
CI uploads coverage and runs offline workflows on Windows. Mutation runs remain an
explicit focused check, not a blanket quality certification or 100% gate.

## Release Gates Still Required

1. PostgreSQL/Testcontainers: real migration upgrade plus transaction/concurrency tests.
   Docker engine must be available; a skipped container test is not a pass.
2. Android: online login/PIN, full offline workout, force-stop/relaunch, delayed reconnect,
   account switch, expired JWT, permissions, large keyboard/text and rest interruptions.
3. Test against updated backend on the APK's configured URL. A health response on PC
   alone does not prove phone routing/firewall/CORS connectivity.
4. Review surviving progression/guardrail mutations and untested UI branches, then add
   targeted tests. Code coverage excludes E2E runtime coverage and is not usability proof.
5. Review dependency audit before distribution. No broad dependency auto-upgrade was
   applied as part of the domain migration.
6. Exercise media, analytics consent, storage pressure, recovery UI and notification
   lifecycle/device timezone changes remain follow-up work before public release.
7. Private beta usability: at least four of five intended users complete a workout
   unaided. Measure baseline activation, completion, logging time and four-week return
   only with appropriate consent. Optional engagement must not reward overtraining.

Diagrams: `diagrams/strength-domain.puml`, `diagrams/strength-offline-sequence.puml`,
`diagrams/strength-components.puml`. These are editable PlantUML sources.
