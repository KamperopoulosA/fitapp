# Mobile-First Feature Pass - FSD / TDD

Date: 2026-10-31. Scope: current working tree, including preserved pre-existing
strength/offline changes. This document supplements, not retroactively replaces,
the assessments under `docs/review` and the 2026-10-18 verification.

## Business Scope

The primary journey is Today -> Train -> exercise-focused workout -> review ->
Summary -> next target -> Progress. A previous online login and PIN setup are
required for offline unlock. Registration and official AI decisions need a server.
The product is a private training tracker, not a medical adviser or social feed.

Success means completed work survives disconnection and restart, the user can
understand the next prescription, and mobile controls are reachable without
scrolling through every exercise. Retention improvement is not assumed.

## Functional Specification

| Area | Current implementation |
| --- | --- |
| Shell | Today, Train, Progress, Coach, Profile; workout route hides normal tabs |
| Logger | One set/exercise focus, previous working ordinal, kg/lb input, optional RIR, overview/options sheets, edit, undo, append, substitution |
| Rest | Persisted deadline, adjustment/skip, no rest on edit or final completion; undo clears associated rest |
| Finish | Strength review sheet with optional signals; early finish explicitly skips remaining sets; atomic pending summary |
| Routine editor | Full-screen simple/advanced editor; real per-set warm-up, working and backoff values; stable entry/set keys; duplicate/reorder |
| Supersets | Two exercises; warm-ups first, alternating working sets, unequal counts, rest at round end |
| Library | Search, equipment/muscle/modality filters, favorites/recents, owner-scoped create/edit/archive, existing exercise details/skill tracks |
| Schedule | Weekday routine/rest choices, date exceptions, recurring occurrence query, version checks and historical timezone snapshots |
| Profile | Training, Schedule, Offline & Sync, Settings; onboarding; Coach no longer duplicates the profile form |
| Progress | Strength trends, timed metrics and mode-filtered history; canonical comparison keys |
| Recovery | Per-mutation reason, retry, routine-as-copy, explicit active-session resolution, settings rebase, redacted export/share |

Favorites, recents and appearance are account-scoped device preferences, not
cross-device synced records. No exercise photos or wger assets/data were imported.
Where no licensed demonstration exists, instructions remain available without a
fabricated demonstration. Media provenance is still an editorial acceptance task.

## Domain And Storage

`WorkoutTemplate` retains the mutable current view. Each successful save writes
an immutable `RoutineRevision` JSON snapshot. `TrainingSession` records the
revision and optional schedule occurrence. `PlannedSet` snapshots prescription,
entry identity, stable set key, optional target RIR and superset grouping. Actual
results remain separate `SetLog` records. Renaming/archiving an exercise does not
rewrite historical prescriptions or merge identities.

New Flyway migrations are V13 revisions/set plans, V14 owned exercise metadata
and next-target plans, and V15 schedule revisions/occurrences. V1-V12 are unchanged
by this feature pass. Existing timed routines and legacy request fields remain.

IndexedDB version 3 adds routine revisions. `commitOfflineChanges` commits local
snapshots and outbox writes/deletions in one transaction, explicitly aborting on
synchronous clone/storage failure. It never reports a successful memory-only
save. Legacy localStorage mirrors support older routes but are not authoritative
for new workout commits. The timed offline path now uses the same durable writer.

## Replay Contract

Mutation versions 1/2 remain readable. Version 3 adds owner and `dependsOn`.
The client topologically orders causal dependencies; the backend checks successful
dependency receipts and serializes replay per account with a database row lock.
Receipts, entity writes and generated IDs commit together. Duplicate requests
recover the original response/mappings. A late finish queued during replay is
drained immediately after the current successful batch, not only on a retry timer.

The `/sync/changes` implementation still returns a refreshed bootstrap, not a
true delta stream. This is correct for the current small cache but remains a
scalability trade-off, not a completed incremental-sync optimization.

Recovery as a copy creates new routine-entry IDs and separate revision IDs,
rewires dependent sessions and mutations, and keeps actual results. Recovered
sessions become unscheduled because their original occurrence belongs to another
routine. Ambiguous legacy revisions require export/manual review. No queue is
silently discarded on conflict, logout or account switching.

## Progression And AI

Working sets drive double/fixed-load/rep/time progression; warm-ups and backoffs
do not. Missing or skipped observations cannot justify an increase. Mixed working
loads/strategies repeat with an explanation. Partial in-range double progression
keeps load and adds at most one repetition per working set. RIR zero is effort,
not a failed completion. Device previews use shared golden fixtures with Java.

The backend generates candidate IDs and their numeric plans. The LLM selects
only those candidates; confidence must be finite and >= 0.65, selection IDs must
match exercises and be unique, and medical-style instructions are rejected.
The system prompt treats profile/history/notes as untrusted data. A bounded
executor and provider HTTP timeouts limit resource use; the decision deadline is
2500ms. Timeout/error/rejection retain deterministic targets. Async narration
cannot rewrite a saved recommendation. Arbitrary user-edited draft targets are
validated as user input and are not represented as AI-approved targets.

## Operational Limits And Gates

- PIN is local access control, not encryption of all IndexedDB data. Rooted-device,
  WebView compromise and token-at-rest protection need a separate security pass.
- Debug allows LAN HTTP; main/release network configuration rejects cleartext.
  Android backup is disabled to avoid copying local credentials/workout caches.
- Reminders/challenges stay build-gated/default-off. Notification permission,
  force-stop/reboot, timezone and account-change lifecycle need device acceptance.
- Browser viewport tests are not evidence of Android keyboard/lifecycle behavior.
  No attached device or AVD was available during this pass.
- Focused PIT survivors and dependency advisories remain release blockers until
  triaged. The APK is an internal debug build, not a signed/public release.

## Inspiration

wger informed simple/advanced editing, separate prescribed/actual values,
alternating supersets and workout/rest-day scheduling. No wger code, domain model,
bulk catalog/media or API dependency was incorporated.
References: [routine manual](https://wger.readthedocs.io/en/latest/manual/routines.html),
[routine API concepts](https://wger.readthedocs.io/en/latest/api/routines.html).
