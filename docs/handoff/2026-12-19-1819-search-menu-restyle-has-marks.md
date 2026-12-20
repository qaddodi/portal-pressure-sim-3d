# search-menu-restyle-has-marks

Logged: 19 Dec 2026 6:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** review I-13 blamed the search menu's collapsing groups (layout transitions) for jank while typing. Measured headless (desktop Chromium, typing "portal hypertension" then "tips"): layout was 40 ms in all; style recalc was 210 ms, up to 24 ms a keystroke, 16,000 elements restyled. The cause: `.app.thumb:has(#treatCard:not([hidden]))` (the build's fade-hidden plugin makes it ask about `data-fade`) and the stain pill's `:has(> #stainSeg[data-fade="off"])`: every fade anywhere asked the whole app a question.
**Fix:** marks instead of questions: `.treat-up` on .app (Shell.tsx, from the Treat store) and `data-off` on the stain pill. New lint rule `wide-has` (stylesheets, touched lines): no `:has()` on #app/.app, .sh-root, .deck-ui, and none that asks about a fade (`[data-fade]` or `:not([hidden])`). After: 6,700 elements, 110 ms, 12.5 ms max. 30 older rules of the kind remain (lint counts them).
**To test:** iPhone: open Treat, the view pill steps aside; close it, it comes back. Type in Search: the list should keep up. `node --test tests/app-cards.test.ts tests/lint-rules.test.ts`.
