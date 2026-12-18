# Abdomen picture says the page's remainder

Logged: 18 Dec 2026. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Albumin's key line says "leaving 0.4 L" (his 15 Dec rule: printed start less printed drain) while the printed belly picture read 0.5 L from the model's 0.451.
**Fix:** the notes rewrite the abdomen picture's litres to the same paper remainder (`paperAbdomen`, notes-remainder.ts) for the slides whose remainder moved; other pictures are untouched. He picked "figure follows the text rule". Drawn in a render: the belly now reads 0.4 L. The Fig 4 chart's day-0 point still reads 0.5 L.
**To test:** `node --test tests/printed-case-numbers.test.ts`.
