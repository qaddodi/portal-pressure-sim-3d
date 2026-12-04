# Tutorial (first-time hepatologist)

Asked 1 Dec 2026, 1:31 PM ET: "Can you have an opus thread think of a tutorial for the app especially for hepatologist first time users. Its extensive so lots to go through. PDF would be good think/plan it for both letter size and iPhone size."

Plan and mocks: `/mnt/project-files/reviews/2026-12-01-tutorial/` (PLAN.md, tutorial-letter-mock.pdf, tutorial-iphone-mock.pdf).

## His rulings (1 Dec 2026, 1:51 PM ET: "1.1, 2.1, 3.1, 4.1")

1. Pictures: drawn screen diagrams in the app's own ink, with red rings and red step numbers. Not screen captures.
2. Scope: all 16 chapters, in both sizes (Letter and iPhone).
3. The beta start guides stay. The tutorial is linked beside them (Settings › Help › Tutorial).
4. The thresholds page is approved as written in the mock (the 12 rows in `tutorial/content.json` back.thresholds).

Later: "Put the tutorials in the repo obviously to be updated regularly if we need to". The source, the build and a test are in the repo (`docs/tutorial.md`, `npm run tutorial`).

## Traits

- One source of words (`tutorial/content.json`); every number is read from the engine (`tutorial/data.json`), never typed.
- Each chapter: Do this (numbered steps) · You should see (numbers, or what appears) · What it teaches · Try next.
- Every page carries "© 2026 Mohammad Almeqdadi, MD" in its foot with "n of N"; the cover carries the author line "Mohammad Almeqdadi, MD".
- Serif for names and titles, Inter for words; colour only where it means something (red at a Baveno VIII line, the pressure ramp).
- Baveno VIII is the only guideline named.

## Differences from the mocks

- The IR tab is drawn and named "IR" (the app's own tab name), not "IR (HVPG)".
- The iPhone bar has the app's own tabs, read from its bar table (`barControls`, through `tutorial/data.json`, since 4 Dec 2026). History: it had six with Cards until Cards was deleted (2 Dec); the drawing kept the Cards tab until 4 Dec (bug hunt L-1).
- The CSPH patient's numbers are the menu patient's (HVPG 11.1), read from the model, not the deck's.
- Step numbers on the page are red, to match the red numbers on the drawings.

## Rejected

Nothing yet.
