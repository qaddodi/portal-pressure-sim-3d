# uneven letter gaps in the server printed notes

Logged: 29 Dec 2026 1:31 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed PDFs had uneven gaps between letters ("s planchnic", "mes enteric"): headless Linux Chromium rounds each letter to a whole pixel, and the PDF sets letters where the page laid them.
**Fix:** `scripts/notes-pdf.mjs` launches with `--font-render-hinting=none`; the print script is now part of the printing code's key, so every talk prints again.

**Test:** open any PDF on `preview/notes/` after the Notes run; a local print of the Sites talk has even spacing.
