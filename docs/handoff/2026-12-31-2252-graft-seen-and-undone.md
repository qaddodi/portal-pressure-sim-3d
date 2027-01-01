# graft-seen-and-undone

Logged: 31 Dec 2026 10:52 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his words: "there has to be a way to undo placing the graft; also it's not showing a visual of the graft; also the splenic artery ligation is not visualized; also last option "ligation and 6 mm shunt"
is not apparent ligation of what; how much liver is not looking good". The figure read no graft setting and drew no splenic artery at all, and a row pressed again only said the graft was already there.
**Fix:** the liver is cut to a right lobe sized by its volume, its left-lobe vessels go, and it is named Graft; the splenic artery is drawn with its tie while it is ligated; the transplant, ligation and shunt rows take
themselves out when pressed again; the last option reads "Splenic artery ligation and a 6 mm shunt"; How much liver is redrawn to fill its card. The paraumbilical vein is now tied off with the old liver, so a 600 mL graft
reads about 300 mL/min/100 g and 17.7 mmHg with nothing done. New junction skins at the hilum and the hepatic veins' mouth: the deploy bakes them (`node scripts/bake-skins.mjs` here, about 75 s).
The skins' normals are kept in 8191 steps, not 32767 (0.012 degree), so the first download stays inside its budget with the graft's junctions in it.
**To test:** `node --test tests/graft.test.ts`. Load Decompensated cirrhosis, Treat > Procedures > Living-donor transplant, Splenic artery ligation, then press each again; Tests > Graft, all three views.
**Could still be wrong:** on a Mac with Treat and the graft's card both open the card covers part of the graft (a tap card never moves the figure, his 1 Dec rule).
**Found, not changed:** LabelLayer.tsx makes no element for ROUTE_STATIONS, so the collateral routes' names the controller places at the All level look never painted (read in the code, not checked on screen).
