# The tutorial

A first-time hepatologist's tutorial in two PDFs, served beside the beta guides:

- `public/guides/tutorial.pdf`: US Letter, 15 chapters in 6 parts plus the back pages.
- `public/guides/tutorial-iphone.pdf`: 390 × 844 pt pages for reading on an iPhone.

Settings › Help › **Tutorial** (under Guide) opens the iPhone one on a phone and the Letter one everywhere else (`src/ui/shell/tutorial-link.ts`). The beta start guides stay as they are (owner, 1 Dec 2026). The approved spec is `docs/approved/tutorial.md`.

## Where things live

| File | What it holds |
| --- | --- |
| `tutorial/content.json` | Every word: the parts, the chapters (lead, steps, what you should see, what it teaches, try next), the tables and the back pages. |
| `tutorial/data.json` | Generated. Every number, read from the engine, plus the patients, talks, histories, lenses, keys and abbreviations, read from the app. Do not edit. |
| `tutorial/build.json` | Generated. A hash of the sources the PDFs were built from. |
| `scripts/tutorial/data.mjs` | Writes `data.json` (node; runs each patient to equilibrium on the pinned engine). |
| `scripts/tutorial/render.py` | Lays out both PDFs with WeasyPrint, in the app's own fonts. |
| `scripts/tutorial/draw.py` | The drawn screens: the app's screen simplified, with red rings and red step numbers. |
| `scripts/tutorial/build.mjs` | `npm run tutorial`: data, then render, then `build.json`. |
| `tests/tutorial.test.ts` | Fails when a number moved, a bold control word left the app, a placeholder has no value, or the PDFs are older than their sources. |

## Editing

1. Change the words in `tutorial/content.json`.
   - `**Word**` marks a word the app shows (a button, a tab, a patient). The test checks that it is still in `src/`.
   - `{patient.key}` prints a number from the model, such as `{csph.hvpg}`. The patient is a menu preset id or one of the content's own `scenarios` (a preset with drugs or a clot). Keys: pv, whvp, fhvp, hvpg, ppg, ra, ivc, map, lsm, pvVel. Never type a number the model gives.
   - Gradient cells use the app’s colors. When the HVPG is unavailable, its cell names the problem. With a stent its cell shows a dash and the PPG cell shows the PSG.
   - Use `{limits.patients}` for the patient count. The PPG color bands and PSG target also come from `limits` in the generated data.
2. Run `npm run tutorial` (about 30 s). It needs python3 with `pip install weasyprint fonttools brotli`.
3. Run `node --test tests/tutorial.test.ts` and commit the content, `data.json`, `build.json` and both PDFs together.

A step's number on a drawing must match the step it rings: `render.py` refuses a ring numbered past the chapter's last step. A new screen goes in `draw.py` (`mac()` and `phone()`, one branch per `draw` key).

When the engine pin moves, the test fails until `npm run tutorial` re-reads the numbers. When a control is renamed, rename it in `content.json` too, and in the drawing if the drawing shows it.
