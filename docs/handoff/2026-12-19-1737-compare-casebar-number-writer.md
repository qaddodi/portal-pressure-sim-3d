# compare-casebar-number-writer

Logged: 19 Dec 2026 5:37 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Differences table rebuilt its whole JSX every 500 ms while open (review 19 Dec E-16), and the case bar re-rendered its buttons and strip from the whole case store about 7 times a second while days ran (E-20).
**Fix:** the table is its own file (`compare/Differences.tsx`, sheets chunk) on the shared number writer, now `src/ui/live/`: rows are slots, a timer runs only while the panel is open and a moment is pinned. The case bar selects `at`, `phase`, `paused` and `stops`; the day words are two slots and the strip's playhead follows the store directly. Lint rule `live-surface` (was `live-pane-json`) now covers `src/ui/tests`, `compare`, `CaseBar` and `StopCard`, and also bans a store hook with no selector.
**To test:** `node --test tests/live-panes.test.ts`; on a device open Compare then Differences, and play a case: the numbers and the day tick, nothing flickers.
