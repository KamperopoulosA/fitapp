# Density Coach Production Readiness

## Private beta deploy

1. Follow the VPS runbook in `docs/private-beta-runbook.md`.
2. Copy `.env.production.example` to `.env.production`.
3. Set `DOMAIN_NAME`, `FRONTEND_ORIGIN`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
4. Start the stack:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

4. Check health:

```powershell
curl https://your-domain.example/actuator/health
curl https://your-domain.example/actuator/health/liveness
curl https://your-domain.example/actuator/health/readiness
```

Each health endpoint should return HTTP `200` with status `UP`. Caddy proxies `/api/*` and `/actuator/health*` to the backend, and serves all other app routes from the frontend container.

## Smoke test

Use the beta checklist before sharing a build:

```powershell
Get-Content docs\beta-smoke-test.md
```

For first-line monitoring during beta, inspect container logs:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml logs backend
docker compose --env-file .env.production -f docker-compose.prod.yml logs frontend
docker compose --env-file .env.production -f docker-compose.prod.yml logs reverse-proxy
docker compose --env-file .env.production -f docker-compose.prod.yml logs postgres
```

## Backup

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml exec postgres pg_dump -U density_coach density_coach > density_coach_backup.sql
```

## Restore

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T postgres psql -U density_coach density_coach < density_coach_backup.sql
```

## Android beta

The Android app is generated from the Vite app with Capacitor.

```powershell
cd frontend-coach
npm run build
npx cap sync android
cd android
.\gradlew assembleDebug
```

Use `VITE_API_BASE_URL` for the production API base. The app now uses JWT account login, so provide a seeded admin account and at least one test user account for beta testing.
