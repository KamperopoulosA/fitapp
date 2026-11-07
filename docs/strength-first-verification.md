# Strength-First Verification - 2026-10-18

## Automated Results

| Check | Result |
| --- | --- |
| Backend Maven suite | 94 tests: 93 passed, 1 skipped, 0 failures/errors |
| ArchUnit | Passed: new controller/repository and pure progression dependency rules |
| JaCoCo | 78.07% lines (2788/3571); 54.63% branches (902/1651) |
| Frontend TypeScript | Passed as part of fresh production/APK build |
| Frontend Vitest | 49 tests in 21 files passed |
| Frontend all-source V8 coverage | 33.31% lines; 21.34% branches; excludes E2E execution |
| Browser offline E2E | 4 workflows passed, including strength and legacy timed |
| Responsive screenshots | 320px, 390px and 1280px, plus large text and dark Profile; inspected locally |
| Android debug build | Passed, fresh web assets and Capacitor sync |
| APK signing | Android SDK apksigner verifies APK Signature Scheme v2 |
| Git whitespace check | Passed |

Backend tests include profile/account ownership, legacy progression, candidate confidence
boundaries including NaN/infinity, medical phrase rejection, provider error/timeout,
strength target application without routine mutation, undo/substitution snapshot retention,
delayed replay dates, duplicate completion and schedule isolation.

The strength browser workflow creates a custom routine offline, adds warm-ups, logs,
reloads and PIN-unlocks, undoes/relogs a set, appends another set, finishes without rest,
reconnects, receives the official numeric target and applies an editable next-workout draft.
Timed tests cover browser offline and a refused backend connection while Wi-Fi remains on.

## Focused Mutation Results

PIT scope: StrengthProgression, SetPrescription and ProgressionAiDecisionEnhancer.

- 276 generated, 153 killed (55.43%), 76 survived, 47 without coverage.
- Mutated-class line coverage: 294/354 (83%).
- Covered-mutation test strength: 67%.
- No claim of complete mutation coverage; passing the PIT task means execution succeeded.

Reviewed survivor categories and next focused tests:

1. Strength boundaries: exactly half of working sets missing minimum, load equal to one
   increment, exact absolute caps, hold/rep lower bounds as well as upper bounds.
2. Prescription validation: null enum/identity, equipment/grip length/delimiter limits,
   zero increment and rest boundary cases.
3. AI source metadata: assert both decision result AND persisted/displayed target source
   for timeout/rejection; exact confidence upper limit of 1.0.
4. AI context: per-account history capture, typed strength prescriptions, metadata identity,
   multiple/duplicate/mismatched selections, and malicious free-text profile/workout notes.
5. Output-only mutations: label/rationale/order assertions need separate review before
   treating a surviving change as a safety defect or equivalent mutation.

The current report is a baseline for further focused tests, not justification for removing
guardrails or accepting low confidence. No automatic equivalent-mutant exclusions were added.

## APK Artifact

- Path: `frontend-coach/android/app/build/outputs/apk/debug/app-debug.apk`
- Build ID: `2026-10-18T13-33-19-943Z`
- Version code: `1792330399`
- Backend URL: `http://192.168.1.20:8081`
- Size: `4355437` bytes
- SHA-256: `00a13dff7569016971b43d885ec03a73032e6710230fe48aa744d8c7053b78bc`

The packaged JavaScript was inspected inside the APK and contains the LAN backend,
build ID and strength logger. Build products and reports stay ignored by Git.
Install over the existing debug build with the same signing key to retain local data.
Do not uninstall with pending workouts. The updated backend must be deployed/run too.

## Not Verified

- Docker engine did not become available. PostgreSQL/Testcontainers was skipped; Flyway
  upgrades, PostgreSQL transaction behavior and real concurrent replay remain release gates.
- No physical phone, emulator instrumentation, biometric flow, Android permission/lifecycle,
  keyboard, storage-eviction or native notification acceptance was run.
- No live Ollama quality/latency benchmark or production capacity test was run.
- No four-of-five human usability or retention result exists.
- No CI run was triggered remotely. Updated coverage/offline workflow definitions were
  verified locally through the corresponding commands, not by claiming a GitHub run.
- Dependency audit findings from npm installation remain: 24 advisories reported at install
  time (2 low, 5 moderate, 15 high, 2 critical). Triage is required before public distribution;
  no blanket audit fix was applied during this domain change.

Optional challenges/reminders remain off by default. See
`strength-first-implementation.md` for the delivered/deferred matrix and release gates.
PlantUML files are supplied as editable sources; rendering/compilation was not verified.
