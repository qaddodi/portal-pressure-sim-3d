# Five import cycles broken, and a lint check that keeps them gone

Logged: 20 Dec 2026 5:40 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** audit M1: five loops of modules importing each other (vessel shape, shunt ends and skin inventory; circuit skins and map-sewn; card keep and label deck-link, a scene-to-ui loop; the notes figure blocks; endoscopy bleed and jet). Neither side could be loaded or tested alone, and shunt-ends needed a re-entry guard.
**Fix:** what both sides read moved into a leaf (vessels/skin/permanent.ts; the sewn ends into vessels/shape.ts; circuit/inventory.ts; copiedSlideOf into decks/hp/copied-of.ts; deck/figures/shows-figure.ts; jet.ts reads ribbon.ts). Old addresses re-export. The lint now fails on any import cycle in src/ (`importCycles`). No behaviour change: code moved, not edited.
**To test:** Anatomy and Circuit look the same (shunt ends, junction skins), Print notes still prints figures, the endoscope bleed still spurts. `node --test tests/lint-rules.test.ts tests/shunt-ends.test.ts tests/circuit-skins.test.ts`.
