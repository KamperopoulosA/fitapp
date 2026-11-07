# Density Coach UI/UX audit

## Findings addressed

| Priority | Finding | Change |
| --- | --- | --- |
| High | The sync shortcut landed on general Profile and onboarding could block recovery. | Direct Offline & Sync tab URL. Sync renders even when training preferences are unavailable. Onboarding remains in Training. |
| High | An incomplete time-zone edit could throw during date calculation. | Validate before calendar calculation and before saving; retain the input and show a field-level error. |
| High | Profile/Progress tabs did not support manual keyboard selection. Legacy timed editor did not trap or restore focus. | Shared tab semantics, roving focus, linked panels, and native dialogs with Escape and trigger restoration. |
| High | Timed workout controls were separated from logging by a large clock; the completed state still resembled an active set. | Compact phase-aware timer; no pause/rest/sound controls once the workout is ready to finish. Timing and logging rules are unchanged. |
| Medium | Local pending results could be mistaken for an official recommendation. | Pending notice precedes results and includes a recovery link. Summary shows totals before the next target, with details below. |
| Medium | Mixed fixed colors and dense cards weakened contrast and hierarchy. | Shared semantic light/dark colors for the main surfaces and state badges. Today prioritizes the next action; Train presents comparable routine rows. |

## Evidence and remaining work

- Baseline and redesigned offline flows run against an isolated H2 test backend. Inspect `frontend-coach/test-results/ui-before` and `frontend-coach/test-results/ui-after` for local artifacts.
- At 320px, the large-text navigation and the scrollable Train list stay within the viewport. At 1024px, navigation moves to the header. Strength logging retains the dock and bottom action on a 390px viewport.
- Targeted axe scans and keyboard checks cover the tested routes and states, not every legacy/admin surface or assistive technology. Continue contrast cleanup on legacy utilities and validate with a screen reader before release.
- Priority Android checks: open the numeric keyboard during a set; confirm the action remains reachable, test PIN after force-stop, complete an offline workout and verify reconnect, and verify timer behavior after background/resume. No personal device was modified.
- Vite still reports an initial bundle over 500 kB minified. Route-level splitting can be evaluated separately, with offline app-shell caching regression tests. Do not trade offline startup for a smaller first request.
