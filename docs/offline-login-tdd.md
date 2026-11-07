# Offline Login TDD

## Problem

Density Coach is designed for workouts in places where connectivity can be unreliable. Before this feature, the app cached the auth token and user, but the startup `/me` check treated every failure as an auth failure. If the backend was down, the APK cleared the cached session and showed a raw network error.

## Target Behavior

After one successful online login on a device, the user sets a local 4-8 digit PIN. If the backend is unavailable later, the app keeps the cached account locked locally, lets the user unlock with the PIN, and allows cached/offline-first workout flows. Sync resumes only after the device reconnects and `/me` confirms the token is still valid.

## Security Model

- Offline unlock is device-local and requires a prior online login.
- Account creation and first login always require the backend.
- The raw PIN is never stored.
- The device stores a salted PBKDF2/SHA-256 hash plus metadata: user id, email, iterations, failed attempts, and optional lockout timestamp.
- Five wrong PIN attempts create a five-minute local lockout.
- A backend `401` clears the cached auth session and local unlock secret, but it does not delete queued workout data.
- Sign out clears the cached auth session and the local unlock secret for that user.
- Biometric unlock is phase 2. PIN is the required MVP fallback.

## Acceptance Criteria

| Scenario | Expected result |
|---|---|
| First online login/register | User is prompted to set an offline PIN before entering the app. |
| Backend down after prior PIN setup | App shows offline unlock instead of clearing the cached account. |
| Correct offline PIN | User enters the app as offline authenticated and can use cached/offline workout paths. |
| Wrong offline PIN | User gets a clear error; after five wrong attempts, unlock is temporarily locked. |
| Backend reconnect with valid token | Sync validates `/me`, then replays queued mutations. |
| Backend reconnect with `401` | Sync stops with `Needs login`; queued workout data remains on device. |
| Create account while backend is down | UI explains that account creation requires the backend. |
| Sign out | Cached session and local unlock secret are removed. |
| App reinstall/cleared storage | Offline unlock is unavailable until a new online login and PIN setup. |

## Test-Driven Implementation Notes

1. Add unit tests for PIN setup, hash storage, correct unlock, wrong PIN, and lockout.
2. Add auth provider tests that distinguish network failure from `401`.
3. Add auth UI copy tests so `failed to fetch` does not leak to users.
4. Add sync tests proving `/me` validation happens before queued mutation replay.
5. Keep backend REST unchanged; use existing `/api/v1/auth/me` as the reconnect validation point.

## Manual Android Smoke Flow

1. Start backend on the PC and confirm `http://<pc-lan-ip>:8081/actuator/health` works from the phone browser.
2. Build/sync the debug APK with the correct local backend URL for the device network.
3. Install the APK, create or log into an account online, and set the offline PIN.
4. Stop the backend or disconnect the PC from the network.
5. Kill and reopen the APK.
6. Confirm the offline unlock screen appears.
7. Unlock with the PIN, open Today/Routines, and complete a workout offline.
8. Restart backend and reconnect the phone.
9. Tap Sync Center retry if needed.
10. Confirm queued data syncs, History/Summary update, and official next target appears.

## Future Biometric Extension

Biometric unlock should be added only after PIN behavior is stable. The biometric path must remain a convenience wrapper around a device-local unlock secret and must keep PIN as fallback for devices or users without biometric availability.
