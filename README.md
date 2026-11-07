# Density Coach

Density Coach is a private-beta strength-first workout tracker with a separate timed/density mode. The core loop is Today -> Train -> Workout -> Summary -> Next Target -> Progress, with account-scoped offline workouts and bounded AI candidate selection.

## Project Layout

- `backend-coach`: Spring Boot 3.4, Java 21, Maven, JPA, Flyway, PostgreSQL, JWT auth, Spring AI client foundations.
- `frontend-coach`: React 19, Vite, TypeScript, Tailwind, TanStack Query, Capacitor Android.
- `docs`: beta runbooks, smoke tests, production notes, API and architecture docs.
- `infra`: Caddy reverse proxy config for production Docker deploys.
- `.codex/skills`: project guidance files for Java, Spring Boot, and software architecture work in this repo.

## Local Setup

Start PostgreSQL:

```powershell
docker compose up -d
```

Run the backend:

```powershell
cd backend-coach
$env:DB_URL="jdbc:postgresql://localhost:15432/density_coach"
$env:DB_USERNAME="density_coach"
$env:DB_PASSWORD="density_coach"
$env:PORT="8081"
.\mvnw.cmd spring-boot:run
```

Run the frontend in a second terminal:

```powershell
cd frontend-coach
npm.cmd ci
npm.cmd run dev
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8081`
- Vite proxy target: `http://localhost:8081` if `VITE_API_BASE_URL` is unset and the proxy is used.

For Android emulator builds against a local backend:

```powershell
cd frontend-coach
npm run android:sync:local
```

## Local Development Defaults

`backend-coach/src/main/resources/application.yml` includes local-only defaults for `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` so the app can boot quickly during development.

Production uses `application-prod.yml` and requires these environment variables:

```dotenv
FRONTEND_ORIGIN=https://your-domain.example
DB_URL=jdbc:postgresql://postgres:5432/density_coach
DB_USERNAME=density_coach
DB_PASSWORD=replace-with-strong-password
JWT_SECRET=replace-with-long-random-secret-at-least-32-chars
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-strong-admin-password
AI_ENABLED=false
AI_PROVIDER=disabled
AI_MODEL=deterministic-fallback
```

Do not commit `.env.production`.

## MVP+ Coach And Progression

The backend owns progression. `ProgressionEngine` generates validated targets first. When enabled, Spring AI can select only supplied candidate IDs within the configured decision deadline (default 2500ms); invalid, unavailable or late responses use deterministic fallback. Richer coaching is asynchronous and never rewrites saved targets. AI is disabled by default with `AI_ENABLED=false`.

New MVP+ endpoints:

- `GET /api/v1/exercises`
- `GET /api/v1/exercises/{id}`
- `GET /api/v1/skills/tracks`
- `GET /api/v1/profile/training`
- `PUT /api/v1/profile/training`
- `GET /api/v1/progress/overview`
- `GET /api/v1/progress/exercises/{exerciseId}`
- `GET /api/v1/coach/today`
- `GET /api/v1/coach/sessions/{sessionId}`

Provider-specific Spring AI starters are isolated behind Maven profiles:

```powershell
cd backend-coach
.\mvnw.cmd -Pai-openai spring-boot:run
# or
.\mvnw.cmd -Pai-ollama spring-boot:run
```

## Test Commands

Backend:

```powershell
cd backend-coach
.\mvnw.cmd test
```

Frontend:

```powershell
cd frontend-coach
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Android debug build, when Android SDK is installed:

```powershell
cd frontend-coach
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

## MVP Smoke Test

1. Register or log in.
2. Confirm templates load.
3. Start a workout.
4. Log at least one completed, failed, and skipped set.
5. Finish the session with RPE, joint stress, and energy.
6. Confirm the summary, next target, coach insight, progress overview, history, and session timeline show the completed session.
7. Confirm Exercises shows the catalog and skill tracks.
8. For admin accounts, confirm Admin loads users, recent sessions, and audit events.

Use `docs/beta-smoke-test.md` for the full private-beta checklist.

## Strength Beta And Reproducible APK

The five main views are Today, Train, Progress, Coach and Profile. Existing routes and timed routines remain available. New custom routines default to strength with numeric load/repetition prescriptions; warm-ups do not drive progression. Offline summaries are previews until official sync.

Build a fresh debug APK for a phone on the same Wi-Fi (replace the address with the PC's reachable backend):

```powershell
cd frontend-coach
npm.cmd run android:apk -- http://192.168.1.20:8081
```

The build uses isolated temporary Gradle output folders and prints the artifact path, build ID, version code and SHA-256. Output: `frontend-coach/android/app/build/outputs/apk/debug/app-debug.apk`; metadata: `density-build.json` in the same ignored folder. `10.0.2.2` is emulator-only. The backend must also be updated for strength/sync APIs.

Verification and rollout details: [Strength-first implementation](docs/strength-first-implementation.md). Optional challenges/reminders remain disabled unless `VITE_ENGAGEMENT_ENABLED=true` at build time; physical-device acceptance is required before enabling them.

## Mobile Feature Pass (2026-10-31)

Current functional/technical contracts: [Mobile FSD/TDD](docs/mobile-first-fsd-tdd.md).
Architecture trade-offs: [Revision/outbox ADR](docs/adr/001-mobile-revisions-and-atomic-outbox.md).
Fresh test results, artifact hash and remaining gates: [Mobile verification](docs/mobile-first-verification.md).
Upgrade, conflict recovery and physical-phone acceptance: [Recovery runbook](docs/mobile-recovery-runbook.md).
PlantUML sources are under `docs/diagrams/mobile-*.puml`. The APK is an internal
debug artifact until the documented device, mutation and dependency gates close.

## Production Deployment

Use the Docker production stack:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Operational details live in `docs/private-beta-runbook.md` and `docs/production-readiness.md`.
