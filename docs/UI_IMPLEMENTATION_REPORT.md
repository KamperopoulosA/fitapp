# Density Coach UI implementation report

## Scope

Frontend-only UI/UX pass. No backend contracts, schema, IndexedDB layout, authentication logic, progression rules or offline replay behavior were changed in this pass. Existing workspace changes were preserved. The Android artifact is internal debug only.

## Skill inputs

| Source | Reviewed pin and disposition |
| --- | --- |
| Existing Density Coach skills | Used local UX, frontend and QA guidance; unchanged. |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Pinned CLI `2.15.0`, bundled assets only. The CLI rejected `--dry-run`; used offline generation in a temporary directory and copied only the selected skill. Ran its search with bundled Python 3.12. Retained the flat layout and visible focus guidance, not the suggested marketing hierarchy or hosted fonts. |
| [Impeccable](https://github.com/pbakaus/impeccable) | `687bc381bc9091bf252c0a05303640561014a425`, installed repo-local. Used critique, audit and polish reference guidance with screenshots and axe. No hooks/live mode and no formal Impeccable detector run. |
| [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) | `1a2c79d4e6c4a2283dc2c614b6538cbe1ed5ca62`, installed MIT-declared React Best Practices. Web Design Guidelines staged for inspection but not copied because a redistribution license was not verified for that skill at the pin. Used WAI-ARIA/WCAG and axe for the corresponding checks. |
| [Frontend UI Engineering](https://github.com/addyosmani/agent-skills/tree/main/skills/frontend-ui-engineering) | `301b02b12bff98e4688e6984af6556802322bbde`, installed with the shared accessibility checklist. |

Installed files are in root `.agents/skills`, with unique frontmatter names. Skill picker discovery in a fresh Codex session was not verified. No global packages or skill hooks were installed. Codex Frontend Design and Taste were reference-only.

## Verification

| Check | Result |
| --- | --- |
| Baseline offline E2E | 4 passed before changes. |
| Typecheck, Vitest, Vite build | 64 tests across 25 files. Typecheck and production build passed. |
| Offline Playwright and UI checks | 5 scenarios: timed offline/outage at 390px and desktop, strength offline and revision replay, and responsive/keyboard/theme UI checks. |
| Axe | No violations on the scanned Today and Train states. This is not a full conformance audit. |
| Visual evidence | Baseline offline captures at existing test viewports. After: Train at 320/390/768/1024/1440px in light and dark; additional strength, timed, summary, exercises, profile, progress and coach captures from the offline scenarios. 320px Train also uses large root text and 480px height. |

Offline tests exercise restart/PIN, logging, pending Summary, reconnect and official history, including timed retry without duplicate sets. Existing unit tests cover atomic storage failure, refusal of memory-only saves, conflict retention and routine-copy recovery. No native WebView fault injection or manual Android acceptance was performed.

## Local use

- Frontend preview: `http://127.0.0.1:5273/`. The regular backend on `8081` was unavailable at verification; online login and sync need it.
- Debug APK: `frontend-coach/android/app/build/outputs/apk/debug/app-debug.apk`. See adjacent `density-build.json` for the build ID, version code, configured Wi-Fi backend and SHA-256.
- Rebuild from `frontend-coach` with `npm.cmd run android:apk -- http://192.168.1.20:8081` when the PC has that address. No deployment or installation was performed.
