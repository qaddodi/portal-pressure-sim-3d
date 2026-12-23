# live site ships no feedback address

Logged: 22 Dec 2026 7:57 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the live site (main, 19 Dec) had the feedback address in its public script files. His card, 22 Dec: "Take it off now".
**Fix:** pages.yml hands no build the address, so the live rebuild has none and no Send feedback row, until main is merged.
**To test:** after the deploy, live Settings has no Send feedback row. `node --test tests/pages-workflow.test.ts tests/release.test.ts`.
