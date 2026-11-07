# Density Coach UI design system

The product is a training tool. Prioritize today's workout, the current set, and the result of the last action. Use flat sections, lists and comparison rows; reserve borders and tinted surfaces for actionable or distinct content.

## Foundations

Tokens live in `frontend-coach/src/styles.css` and switch with the existing account-level theme preference.

| Role | Tokens | Usage |
| --- | --- | --- |
| Surfaces | `--canvas`, `--surface`, `--subtle`, `--border` | App background, controls, secondary rows, separators |
| Text | `--text`, `--muted` | Content, captions and descriptions |
| Action | `--accent`, `--on-accent`, `--accent-hover`, `--accent-surface` | Primary action, selected destination |
| Feedback | `--positive-bg`, `--work-bg`, `--work-text`, `--info-bg`, `--info-text`, `--danger-bg`, `--danger` | Saved, work, rest, pending, errors |
| Focus | `--focus` | High-visibility keyboard focus on both themes |

System fonts work without network downloads. Use 14px captions, 16px inputs and body, 20px section headings, and 24–32px for primary data or headings. Use tabular numbers for counts, input steppers and clocks. Use a 4px spacing rhythm and up to 8px radius on framed surfaces. Keep animation to feedback and honor reduced motion.

## Components and behavior

- **Shell:** five destinations; bottom navigation below 1024px, header navigation above. Active workout screens replace the global navigation with workout controls. The sync shortcut deep-links to `/profile?tab=sync`.
- **Controls:** use the shared primary/secondary buttons, icon controls with labels, and `form-input`. Workout actions target at least 48px. Status is expressed with text as well as color. Do not render false success while a save is in flight.
- **Tabs:** use the shared `Tabs` component for view changes within a route. Arrow keys and Home/End move focus; Enter/Space activate. Tabs and panels are linked with accessible names and IDs. Route navigation uses links, not tab roles.
- **Sheets:** the native `Sheet` names its dialog from the heading, handles Escape, and returns focus to a connected trigger. Full-height editors scroll within the sheet. Sticky action areas yield at short viewport heights.
- **Timed logging:** show phase, set position, compact clock and progress, then logging actions. After the last set replace the timer and rest actions with a ready-to-finish state. The clock does not announce every tick.
- **Summary:** distinguish a locally stored workout from an official synchronized result before the target. Put results and recommendation above detailed comparisons. A local target is a preview, not an AI decision.

## Checks when adding UI

Verify keyboard-only activation and dismissal, both themes, larger text, and 320px width. Check that the visible sticky bar does not cover the focused control. Use the [WAI-ARIA tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) for tab behavior and [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for contrast and focus. Browser axe results do not certify Android WebView behavior.
