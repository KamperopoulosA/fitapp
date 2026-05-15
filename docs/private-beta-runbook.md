# Density Coach Private Beta Runbook

Use this runbook when deploying or operating the private beta on a Docker VPS.

## Required VPS Setup

- Docker Engine with Docker Compose v2.
- DNS `A` record for the beta domain pointing to the VPS public IP.
- Firewall exposes only `80` and `443` publicly.
- PostgreSQL is only reachable inside the Docker Compose network.

## Production Environment

Create `.env.production` on the VPS. Do not commit this file.

```dotenv
DOMAIN_NAME=density-coach.example.com
FRONTEND_ORIGIN=https://density-coach.example.com
VITE_API_BASE_URL=/api
POSTGRES_DB=density_coach
POSTGRES_USER=density_coach
POSTGRES_PASSWORD=replace-with-strong-password
JWT_SECRET=replace-with-long-random-secret-at-least-32-chars
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-strong-admin-password
```

## Deploy

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

Expected result:

- `postgres` is healthy.
- `backend`, `frontend`, and `reverse-proxy` are running.
- Caddy serves HTTPS for `DOMAIN_NAME`.

## Health Checks

```powershell
curl https://density-coach.example.com/actuator/health
curl https://density-coach.example.com/actuator/health/liveness
curl https://density-coach.example.com/actuator/health/readiness
```

Expected result: HTTP `200` and `{"status":"UP"}`.

## Smoke Test

Run the full checklist in `docs/beta-smoke-test.md` before inviting beta users.

Minimum pass:

- Admin login works.
- Test user registration/login works.
- Templates load.
- Session can start, log sets, finish, and show summary.
- History and Session Timeline show the completed session.
- Admin can update, disable, reset password, delete users, and see audit events.
- Restarting containers preserves users and session history.

## Support Commands

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml logs backend
docker compose --env-file .env.production -f docker-compose.prod.yml logs frontend
docker compose --env-file .env.production -f docker-compose.prod.yml logs reverse-proxy
docker compose --env-file .env.production -f docker-compose.prod.yml logs postgres
```

## Restart

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml restart
```

## Stop

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml down
```

Do not use `down -v` in beta unless intentionally deleting production data.

## Backup

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml exec postgres pg_dump -U density_coach density_coach > density_coach_backup.sql
```

## Restore

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T postgres psql -U density_coach density_coach < density_coach_backup.sql
```

## Account Recovery Policy

Private beta password recovery is admin-assisted:

- Users who know their current password can change it in the app.
- Users who forget their password contact the admin.
- Admin resets the password from the Admin screen.
- Email reset links are not enabled in private beta.

## Android Beta Check

For local emulator testing:

```powershell
cd frontend-coach
npm run android:sync:local
```

For production API testing, build with `VITE_API_BASE_URL=/api` for the deployed domain before syncing Android.

Before Play Store internal testing:

- Configure release signing keystore.
- Run `npm run android:bundle`.
- Verify login and the template -> session -> summary -> history loop on a real Android device if possible.
