# Mobile Migration And Recovery Runbook

## Before Upgrade

1. Do not uninstall an APK with unsynced work. Install an update signed with the
   same debug key; clearing app storage also removes local workouts and PIN.
2. Export unresolved work from Profile -> Offline & Sync. Exports omit credentials
   but still contain personal workout information; handle them as private data.
3. Back up PostgreSQL before deploying additive migrations V13-V15. Deploy the
   backend before distributing the v3-outbox APK.

## Build And Connect

From `frontend-coach`, run:

```powershell
npm.cmd run android:apk -- http://192.168.1.20:8081
```

Replace the IP when the PC's LAN address changes. Phone and PC need the same
reachable Wi-Fi/LAN, backend listening on 8081, firewall allowance and Postgres.
The APK contains its web frontend; Vite is not needed on the phone. Ollama is
optional: deterministic progression remains available without a provider.

Output is `android/app/build/outputs/apk/debug/app-debug.apk`; `density-build.json`
records URL, build ID, version code, bytes and SHA-256. Gradle outputs are isolated
in a fresh TEMP directory to avoid prior OneDrive file-lock failures. No global
PowerShell execution-policy change is needed because commands use npm.cmd.

## Recovery

- Needs login: sign back into the queue-owning account. Do not register another
  account expecting it to inherit that queue. 401 blocks replay but preserves it.
- Routine conflict: review the failing row and use Save as copy. This rewires
  dependent local revisions/workouts; recovered workouts become unscheduled.
- Different active server session: resume/finish it or explicitly confirm its
  cancellation. Retry only after resolving that server state.
- Training settings conflict: compare desired settings, then explicitly keep the
  local version against the latest server version; dependent mutations are kept.
- Storage failure/quota: keep the screen's inputs, free space and retry. Do not
  claim Saved on device until the transaction completes.
- Unknown-owner/ambiguous legacy payload: export for manual review. Never assign
  its owner based only on whoever happens to be signed in.

## Device Acceptance Checklist

- [ ] Online register/login, PIN setup, cache complete.
- [ ] Airplane-mode cold start and PIN unlock after force-stop.
- [ ] Offline custom exercise/routine, warm-ups, unequal superset, edit/undo/add.
- [ ] Keyboard open, large text, short viewport: numeric inputs/CTA reachable.
- [ ] Background/foreground preserves rest deadline and local results.
- [ ] Finish offline, restart, reconnect, official history/target exactly once.
- [ ] Account switch, expired token, conflict and export/share recovery.
- [ ] Permission denial, reminders cancellation/reschedule and timezone change
      before enabling engagement flags.
- [ ] At least four of five target users complete a workout without assistance.

No boxes are pre-checked based on browser tests. There was no attached Android
device or configured AVD in this environment at verification time.
