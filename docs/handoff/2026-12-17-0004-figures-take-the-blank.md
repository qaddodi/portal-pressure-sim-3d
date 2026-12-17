# Figures take the blank (notes, kind C)

Logged: 17 Dec 2026 12:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** "figures should take up blank space when there isn't enough text". Varices p5: Fig 7 was a plate with nothing beside it, so the right half of the page stood blank (154 mm). Varices p7 had a 64 mm gap.
**Fix:** a plate whose figure has no words beside it is laid again as a hero, centred (`tryPlate`). If the hero doesn't fit, it is laid as before. A picture alone in its region, beside an empty column, is set in the middle of the measure and grown to at most 1.3 of a column while the sheet holds it (`centreLoneIn`, in `fillSheets`). Ruling in docs/decisions.md. Real render of 11 core talks: pages with a gap went from 24 to 22, page counts are unchanged, and only varices pages 5 to 7 changed.
**To test:** Print notes, Varices, pages 5 to 7. `node --test tests/notes-wide-grow.test.ts`.
