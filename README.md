# Density Coach

Density Coach is a private-beta fitness app for EMOM and density calisthenics. The core loop is Today -> Routines -> Log -> Summary -> Next Target -> Progress/History, with private coach insights layered over the deterministic progression engine.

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
$env:DB_URL="jdbc:postgresql://localhost:5432/density_coach"
$env:DB_USERNAME="density_coach"
$env:DB_PASSWORD="density_coach"
$env:PORT="8081"
.\mvnw.cmd spring-boot:run
```

Run the frontend in a second terminal:

```powershell
cd frontend-coach
npm ci
npm run dev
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

The backend owns progression. The deterministic `ProgressionEngine` still generates canonical targets first; the Spring AI layer can only add coach insight, cues, risk flags, and audited optional suggestions. AI is disabled by default with `AI_ENABLED=false`.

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
npm run typecheck
npm test
npm run build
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

## Production

Use the Docker production stack:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Operational details live in `docs/private-beta-runbook.md` and `docs/production-readiness.md`.
