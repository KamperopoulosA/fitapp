# Density Coach Beta Smoke Test

Run this checklist before a private beta deploy and after any production stack change.

## Production Stack

1. Copy `.env.production.example` to `.env.production` and set real secrets.
2. Start the stack:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

3. Confirm all containers are healthy or running:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml ps
```

4. Confirm health endpoints through the reverse proxy:

```powershell
curl https://your-domain.example/actuator/health
curl https://your-domain.example/actuator/health/liveness
curl https://your-domain.example/actuator/health/readiness
```

Expected result: each endpoint returns HTTP `200` with status `UP`.

## Web Flow

1. Open `https://your-domain.example`.
2. Log in with the seeded admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Confirm Admin appears in navigation.
4. Open Admin and verify users, recent sessions, and audit log load.
5. Create a new test user from the registration screen.
6. Log out and log in as the test user.
7. Open Templates and verify starter templates load.
8. Start a session from a template.
9. Log one completed set, one failed set, and one skipped set.
10. Finish the session with RPE, joint stress, and energy.
11. Confirm Session Summary shows previous target, completed result, next target, and per-exercise reasons.
12. Open History and confirm the session appears.
13. Open Session Timeline and confirm every exercise block appears.

## Account Recovery

1. As admin, reset the test user password from Admin.
2. Log out and log in with the reset password.
3. As the test user, change password from the account/admin password form if available for the role being tested.
4. Confirm disabled users cannot log in and receive a clear disabled-account message.
5. Confirm deleted users cannot log in.
6. Confirm role/status/password/delete actions appear in the Admin audit log.

## Android Debug Smoke

1. Build and sync Android locally:

```powershell
cd frontend-coach
npm run android:sync
```

2. Open `frontend-coach/android` in Android Studio.
3. Run the app on a Pixel emulator.
4. Confirm login works against the configured API.
5. Complete the same template -> active session -> summary -> history flow.

## Persistence Check

1. Restart the production containers:

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml restart
```

2. Log in again.
3. Confirm users, completed sessions, history, and next targets are still present.

## First Support Commands

```powershell
docker compose --env-file .env.production -f docker-compose.prod.yml logs backend
docker compose --env-file .env.production -f docker-compose.prod.yml logs frontend
docker compose --env-file .env.production -f docker-compose.prod.yml logs reverse-proxy
docker compose --env-file .env.production -f docker-compose.prod.yml logs postgres
```
