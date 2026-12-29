# plain page to download the notes without the app

Logged: 29 Dec 2026 12:01 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "it doesn't load on slow computers at all" and "i want it to print with the figures". The `?notes` list of the push before still fetched 1.7 MB in 109 files (main and three.js preloaded by index.html), and a browser below the floor would get a blank page (the warning is hidden on that page; read from code, not tried on one). Figures needed the app to draw them.
**Fix:** `?notes` now leads to `notes/`, a static page of links to PDFs the server has already printed with their figures, plus zips. No module, no font, no service worker. New: `scripts/notes-pdf.mjs`, `notes-site.mjs`, `notes-talks.mjs`, `.github/workflows/notes.yml`; `pages.yml` restores the PDFs. See docs/notes-download.md. `?notes=list` keeps the app's own list.
**Also:** Print notes' figure waits can be stretched by `ppsPatience` (the server sets 8).

**Test:** open `/preview/?notes` after the Notes run and its deploy; `node --test tests/notes-list.test.ts`.

**Could still be wrong:** not tried on Safari or a truly slow computer. The workflow runs for the first time on this push. The deploy grows by about 180 MB of PDFs and zips. Fig. 9 of the acute variceal bleed notes prints very small. Three figures print missing, held back by the one-patient-one-value check: `masld` alcohol (it reads the Model limit's trial mean as his HVPG), `two-lesions` both, `ten-years` ascites.
