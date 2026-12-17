# label collisions: organ names stay on their organ

Logged: 17 Dec 2026 11:30 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a28d8032f moved organ captions (RIGHT ATRIUM, STOMACH) and some data names off their structure with leader lines; he preferred the before picture (organ names on their organ).
**Fix:** names-dom.ts: organ captions are never moved for strokes (one line, as before); a name within AWAY_LINES (5) of the point it names stays; only a name further off than that, standing on a stroke, looks up to 4 lines for a calm spot. On six non-core talks the pages are now pixel-identical to before a28d8032f, so the push removes the change he disliked and leaves a guard.
**To test:** `node --test tests/notes-names-off-strokes.test.ts`; `npm run notes-pages -- --talks first-tap --pages 1 --device letter` (atrium and stomach on their organ).
