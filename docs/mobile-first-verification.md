# Mobile Feature Pass Verification - 2026-10-31

This verifies the current working tree, not only HEAD. Earlier uncommitted changes
were preserved; no commit/push or public release was performed. The 18 October
report remains a historical baseline and is not this build's certificate.

## Results

| Check | Fresh result |
| --- | --- |
| Backend Maven / Java 21 | 103 tests, zero failures/errors/skips |
| PostgreSQL/Testcontainers | Passed: clean schema/JPA validation, V12 -> V15 upgrade, concurrent duplicate replay |
| ArchUnit | Existing training controller/pure-rule dependency checks passed |
| Shared progression fixtures | Seven cases executed in Java and TypeScript: top/range/missing/poor/zero-RIR/low-energy |
| Backend JaCoCo | Lines 78.80% (3030/3845); branches 56.61% (1148/2028) |
| Frontend TypeScript / production build | Passed; fresh bundle also built inside APK command |
| Frontend Vitest | 64 tests, 25 files passed |
| Frontend V8 coverage | Lines 33.67% (848/2518); branches 23.66% (711/3005) |
| Browser E2E | Four workflows passed; strength plus timed mobile/desktop/backend-refused scenarios |
| Android assembleDebug | Passed with fresh Capacitor assets and isolated Gradle outputs |
| APK signature / contents | v2 signature verified; embedded LAN URL/build ID/focus logger/revision fields inspected |
| git diff --check | Exit 0; existing CRLF conversion warnings only |

Browser strength acceptance creates an exercise/routine offline, records warm-ups
and working sets, reloads/PIN-unlocks, finishes, edits the routine, completes a
second workout and reconnects. Server snapshots retain 20kg and 30kg independently;
the first official progression becomes 22.5kg. Timed scenarios verify replay once,
16 completed repetitions, no final rest, pending summary and official replacement.

Responsive checks cover 320/360/430/1280px, increased root text size and dark mode.
Screenshots of Train, Exercises, Profile and the focused logger were inspected.
This is not equivalent to physical keyboard/touch/lifecycle testing. E2E execution
is not included in the unit-coverage percentages, which explains part, not all,
of the frontend coverage gap.

## Bugs Reproduced And Fixed During Verification

- PostgreSQL exercise seed violated template_hint NOT NULL (H2 had not caught it).
- Offline shell asset lookup failed across Vary: Origin/cache modes and produced
  a blank reload; installation now reloads hashed assets and same-origin cache
  lookup ignores irrelevant Vary matching. Cross-origin/API responses are excluded.
- Reconnect during a pending finish left a late mutation waiting for the timer;
  successful replay now immediately drains new writes.
- An intermediate server-active snapshot could overwrite a pending local finish;
  pending writes are protected and Summary stays provisional until official data.
- Batched editor count updates could overwrite each other; updates use the latest
  state and have a dedicated regression test.
- Null/duplicate/mismatched AI selections now reject safely instead of throwing
  or silently overwriting another selection.
- Synchronous IndexedDB write/clone failure now explicitly aborts the entire
  snapshot/outbox transaction rather than allowing a partial commit.

## Focused Mutation Testing

PIT targets StrengthProgression, SetPrescription and ProgressionAiDecisionEnhancer.
Four test classes were selected, including shared golden fixtures and new input
boundaries. Latest run: 319 mutations, 192 killed (60.19%), 74 survived, 53 without
coverage. Mutated-class line coverage 314/377 (83%); covered-mutation strength 72%.

This task succeeded, but the mutation acceptance gate is NOT satisfied. Survivors
include rule boundaries, context construction and output/source metadata. No
equivalent-mutant suppression was added and no unreviewed survivor was declared
harmless. Before beta approval, add assertions for all non-equivalent safety
survivors, including exact load/effort caps, per-set preservation, multiple-candidate
selection, per-user context and bounded-executor saturation/cancellation.

Reports remain in ignored build folders: backend-coach/target/site/jacoco,
backend-coach/target/pit-reports, frontend-coach/coverage and frontend-coach/test-results.

## Artifact

- APK: `frontend-coach/android/app/build/outputs/apk/debug/app-debug.apk`
- Build ID: `2026-10-31T19-05-11-942Z`
- Version code: `1793473511`
- Backend: `http://192.168.1.20:8081`
- Size: 4,504,496 bytes
- SHA-256: `7a512aeb7576af2e994fccfe04acadd039f2f5562cea249dcb6cb34189452d7a`

This is an INTERNAL DEBUG APK, not a signed Play Store release or beta approval.
At handover the backend health endpoint on 8081 was not reachable; the frontend
preview on 5273 returned HTTP 200. No existing backend process was stopped/replaced.
The backend must run the new migrations/services. Browser Vite is not needed for
the installed phone app. Install over the same debug signature without deleting
pending data. The build script's density-build.json is the authoritative artifact
metadata if another build is generated later.

## Unclosed Release Gates / Next Work

1. No connected phone or configured AVD was available (`adb devices` and AVD list
   empty). PIN cold start, keyboard, force-stop, WebView persistence, lifecycle,
   export/share and notifications still require the runbook's Android acceptance.
2. PIT survivors/no-coverage require classification and further tests. Frontend
   component coverage remains low outside durability/sequence helpers. Add direct
   focus-logger timer/edit/undo tests, recovery UI tests and quota/upgrade scenarios.
3. `npm audit --omit=dev` reports ten dependency entries: two critical, four high,
   four moderate. These include Capacitor's npm/build dependency chain, tar and
   react-router packages; this is not proof that every advisory is exploitable in
   the APK. Triage/update/test before distribution; no forced downgrade/audit-fix
   was applied. The CLI currently being a production dependency affects this count.
4. Reminders/challenges remain default-off; native permission/timezone/reboot and
   cancellation behavior is not certified. No human 4/5 usability study, retention
   experiment or live Ollama latency/quality/capacity benchmark was performed.
5. Extended multi-day chaos, storage eviction, every legacy queue-upgrade variant,
   server load testing and a security assessment remain. The baseline automated
   scenarios do not establish exhaustive correctness.
6. PlantUML sources were updated but not rendered/compiled in this pass. Exercise
   demonstration media still need verified licensing/editorial approval.

Use docs/mobile-first-fsd-tdd.md for behavior/trade-offs and
docs/mobile-recovery-runbook.md for migration, recovery and device acceptance.
