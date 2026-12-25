# spleen falls match the studies

Logged: 23 Dec 2026 10:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the spleen talk's patient lost 4% of her HVPG after partial splenic embolization and 7% after splenectomy, where the cards' studies measured 22% (Ishikawa 2021, PMID 33629147)
and 25% (Kawanaka 2014, PMID 25200126), and two cards said so. His answer: "Model work", then the card "Grow flow and relax the liver". Root cause, in the engine: splenic artery flow was 27% of gut inflow
at every spleen size (0.46 L/min in decompensated cirrhosis against 0.94 on 4D flow MRI, Brunsing 2021, PMID 33594733), so taking the spleen away took little inflow away.
**Fix:** engine PR 137, pinned here at ee314965 (on the engine's main). The spleen's bed grows with its length and the gut's arterioles give up that conductance, each bed's venules carry the same share,
the grown spleen holds more blood, and the cirrhotic sinusoids relax with the perfused spleen volume once the spleen is embolized or out. Her HVPG now falls from 13.9 to 11.4 mmHg after embolization (18%)
and to 10.4 after splenectomy (25%); the two "falls less than this" lines are off the cards and the notes say what the model assumes. Every pin-fed file is made again: of 361 recorded slides about 200 move,
the HVPG 0.3 mmHg at most, right atrial pressure 0.4, cardiac output 0.3 L/min, ascites 0.2 L, spleen 0.4 cm, platelets 5K. The spleen talk's own readings move further: platelets 71K on its indications slide (was 81K).
Open in the engine's ledger: the mesenteric artery reads 0.60 L/min against Brunsing's 0.87 (recorded as a miss, not bound).
Also (a red the new numbers showed, cause older): the Kidney card printed renal perfusion as the rounded artery less the rounded vein, the tile as the rounded perfusion, so Budd-Chiari read 66 on the card
and 65 on its tile (75.58 less 10.48). The card now prints the tile's number, and the artery as that plus the rounded vein (`src/ui/tests/kidney/model.ts`, one more case in `tests/kidney-card-normals.test.ts`).
The Advanced table's highest-tone row records its moves in `tests/engine-departures.test.ts` (rate 0.05 bpm, portal flow 0.012 L/min, IVC 0.005 mmHg, velocity with the flow).
Printed pages: the spleen and recompensation talks' plans and real-page records are made again; 26 other talks' plans were already out of date at the preview tip from other threads' wording and are left to them.
**To test:** The spleen, slides 10 to 15: the HVPG tile after embolization and after splenectomy. `node --test tests/spleen.test.ts` (it now holds both falls to the studies' range).
The screen-cut table is made again (it was already stale at the preview tip for kidney, landmark-trials, next-bleed and tips-complete). Every talk's baked charts are stale until the bake lands.
