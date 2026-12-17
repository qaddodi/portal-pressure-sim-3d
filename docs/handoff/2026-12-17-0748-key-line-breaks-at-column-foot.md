# key line breaks at column foot

Logged: 17 Dec 2026 7:48 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** printed notes (Letter) left 40 to 56 mm blank at a column's foot where the next heading, its small line, title and key line (about 50 mm) could not stand whole: TIPS p3, Circulation p3, HVPG p2.
**Fix:** `split()` could only break a heading between its parts, never inside its key line. `leadBreak` (notes-pages.ts) now breaks the key line between words when nothing else fits: 3 lines stay under the heading, 2 or more go on at the next column's head (marks kept, `joined` and the heading-ahead path carry the rest). Gaps of 30 mm or more, real pages: TIPS 301 to 154 mm (16 to 14 pages), Circulation 86 to 35, HVPG 273 to 226; variceal-bleed, next-bleed, ascites, carvedilol no worse apart from a shorter last page.
**To test:** `npm run notes-pages -- --talks tips-complete --pages 3,4 --device letter --out <dir>`; `node --test tests/notes-break.test.ts`.
