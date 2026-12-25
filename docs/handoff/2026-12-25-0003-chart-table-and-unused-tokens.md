# chart table and unused tokens

Logged: 25 Dec 2026 12:03 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (25 Dec app review, F4 and F10) a live chart's screen-reader table kept the numbers the chart mounted with, so VoiceOver read day 0 for ever. 74 design tokens were declared and never read.
**Fix:** Chart.tsx's live redraw painted past React; it now rewrites the hidden table once a second and at a pause (table.ts `tableFollower`), and the caption names the window as the head does. The unread tokens are gone from theme-tokens.js and tokens.css. Nothing on screen changes.
**To test:** `node --test tests/charts-data-table.test.ts tests/bigtime.test.ts`; `npm run lint` (gen:theme stays in step). Not heard with a real screen reader.
