# lighter first download

Logged: 24 Dec 2026 11:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 25 Dec review, speed lane: the maths face shipped whole (394 kB) for a few glyphs; the print fonts (about 1 MB) were saved on every phone; the
first-download count and the offline copy left out about 200 kB a start fetches before the cover lifts (dynamic imports).
**Fix:** equations are set from a 56 kB part of STIX Two Math (`scripts/gen-math-font.py`), the whole face only for a character it lacks, never ahead; equations draw
pixel for pixel the same (headless, old file against new). A phone saves `fonts/pdf/` once it has printed (and after an update), not before; Mac and iPad unchanged.
`pwa.mjs` `EARLY` puts the two early imports in the install list and the count: 3,655 to 3,845 kB, nothing new downloaded. Baked patients (122 kB) stay late on purpose.
**Left alone:** the big scene chunk (F3, deferring it moves shader compiles, another thread's), the chunk count and stylesheet split (F11, F14), the heap pin (F12, the
gate has no browser), the stale-bake notice (F10, it would be seen: needs a mock).
**To test:** `node --test --test-force-exit tests/pwa.test.ts tests/font-coverage.test.ts`; on an iPhone open a talk with an equation (HVPG) and see it reads as before.
