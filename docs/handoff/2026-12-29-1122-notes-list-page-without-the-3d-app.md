# ?notes lists every talk, to download notes without the 3D app

Logged: 29 Dec 2026 11:22 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "is there a way to download notes without laoding the entire interface?" and "i want when i open ?notes there's a list of all the talks you know to download". His computer is slow.
**Fix:** `?notes` alone is a plain page (`src/ui/deck/notes-list/`) with every talk under the menu's headings. Picks give one PDF (`?notes=a,b`). "Without 3D pictures" is the default (`&nofig`): no frame, no app, no WebGL; charts and tables stay. "With 3D pictures" is Print notes as before.
**Also:** `CORE_TALKS` and `SECTIONS` moved to `menu/talk-groups.ts` (library.ts re-exports); a Row check can be a checkbox (`many`).

**Test:** open `/preview/?notes`, tick two talks, Get notes. `node --test tests/notes-list.test.ts tests/notes-figures-mounts.test.ts tests/notes-cover.test.ts`.
Headless (no GPU), local build with the preview's chart files: one talk 5 s, three 18 s, one with pictures 73 s.

**Could still be wrong:** a few sentences in the notes speak of "the figure", which is not there without 3D pictures. The browser still downloads some app files (it does not start them). Not tried on Safari or a slow computer.
