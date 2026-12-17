# notes-caption-across-beside

Logged: 17 Dec 2026 11:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** printed notes (Prehepatic p3 and, after the p8 fix of 3682e2b96 re-flowed the talk, p12) had about 30 to 65 mm blank beside a plate: the words beside the figure run shorter than figure and caption together, and the next unit (heading plus wide chart) cannot stand beside it. He wants the figures big, not smaller. The p12 blank was caused by my earlier push (p8's blank moved there).
**Fix:** two more versions per sheet (Try.capAcross, Try.capBeside; the judge keeps the better, nothing shrinks): the caption runs across the plate's foot (the words keep the whole figure height beside it), or sits in the words' column after the words. plateOf(across) leaves the caption out of the float stack, plateEls splits the figure from its caption row. General for every talk (not hero or group plates); versions that read neither knob are not laid again.
**Measured** (blank runs of 25 mm or more, real pages, same figures): Prehepatic 176 to 90 mm, HVPG 120 to 111, TIPS complete 189 to 118; landmark trials, where-resistance, hyperdynamic, ascites unchanged. Prehepatic p10 still has 54 mm under its Sources line: the next block (heading plus two wide charts) does not fit there; not fixed.
**To test:** `npm run notes-pages -- --talks prehepatic --pages 3,10,12 --device letter`; `node --test tests/notes-wrap.test.ts tests/notes-knobs.test.ts` (4 notes-wrap failures already red before this push).
