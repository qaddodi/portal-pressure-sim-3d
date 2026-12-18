# names off vessels

Logged: 17 Dec 2026 11:21 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Final notes review item 7: names lie on vessels and tissue in nearly every 3D scene and lobule plate (hvpg Fig 4 and 5, lobule Fig 7, two-lesions Fig 7, where-resistance, sites, outflow).
**Fix:** root cause: `clearNames` (names-dom.ts) let a name stay on a vessel when it stood at the structure it names (the 17 Dec "stays on its structure" rule), looked only 3-4 lines away otherwise, and its later re-placing steps (home, own place) moved names back onto strokes; a name whose leader is only a guess stays (design lead 14 Dec: a leader the notes move must be known to end at its point). Now the last step of `settleMeets` slides any name still over 3+ strong-ink cells to the nearest bare paper within `LEAVE_LINES` (12 lines), its leader drawn to its point, never into a panel's letter corner (`PANEL_LETTER_MM`). Kept as they were: organ captions on their organ (his 17 Dec ruling), a reading beside its bracket, sinusoid plate names, probe readings whose leader is baked into the picture (nothing to move them with). Ruling logged in docs/decisions.md.
**Result (real pages, Letter, notes-proof rule 4 on hvpg, lobule, two-lesions, where-resistance, sites, outflow):** names on strokes 170 to 85, names overlap 0 to 0, words near 23 to 23, holes and figure faults unchanged. Left: organ captions, plate names, probe readings, readings beside brackets.
**To test:** `node --test tests/notes-names-off-strokes.test.ts`; `npm run notes-pages -- --talks hvpg --pages 3,6 --device letter` (Fig 4 names stand outside the hexagon on leaders).
