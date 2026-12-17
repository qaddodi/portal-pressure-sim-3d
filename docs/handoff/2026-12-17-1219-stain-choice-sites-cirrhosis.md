# stain choice sites cirrhosis

Logged: 17 Dec 2026 12:19 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his comment on the printed Sites Fig. 8 (the cirrhotic lobule): "change this to trichrome stain or show both, including in the slide deck too (have the user choose which stain when presenting lobule cirrhosis)". The slide could only ever show the gross lobule, because slides own the stain (SLIDE_OWNED_LAYERS).
**Fix:** a compare button kind `stain` (decks/controls.ts, like `unit`): Sites 5 (`sites/sin`) gets a "Stain" row, Gross and Trichrome, laid on in `decks/lobule-stain.ts`. Pressing it stains the lobule for that slide only (`controls-run.ts pickStain`, scene only; the viewer's own stain pick is not written). The notes already print one figure per button, so Fig. 8 prints 8a Gross and 8b Trichrome side by side. Other lobule slides with a row of their own (carvedilol, where-resistance) and the two trichrome teaching slides are unchanged; add a slide to STAIN_CHOICE to give it the row.
**To test:** `node --test tests/trichrome-slides.test.ts`. In the app: open Sites and causes, slide 5, press Trichrome under "Stain". Notes: `npm run notes-pages -- --talks sites --pages 4 --device letter --out DIR`.
