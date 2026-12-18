# Notes captions follow the drawn picture

Logged: 17 Dec 2026 10:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** final review item 4. Hvpg Figs. 2 and 17 (hepatic veins, heart) were captioned "the portal veins in the abdomen"; the stained lobule (Lobule Fig. 4, Ncph Fig. 10) "Liver lobule, pressure" with a pressure scale; Gastric varices Fig. 11 said "looks the same" for a button it prints no panel for; the encephalopathy index sat in the blood table with a High flag; the no-flow Doppler sentence stood as a lone paragraph.
**Fix:** `namesOf` read no name group that carries data-anchor, data-marker or data-rank (nearly all of them), so every legend judged the figure by no names. It reads them now (not "No reading"), organs are context, a named catheter shot captions its slide, a stained slide's caption and key say the stain, a panel that stands for folded buttons says "Panel a also stands for ...", the index prints under its own "Risk index" title with no reference or flag, and the no-flow sentence joins the last paragraph. Left on purpose: "None" cells (his H2 ruling, 14 Dec), PPG on the stent card (app text), "In section N." fillers and "looks the same" figures (his open pick).
**To test:** `node --test tests/notes-captions.test.ts tests/notes-pair-alike.test.ts tests/notes-tables-readings.test.ts`; `npm run notes-pages -- --talks hvpg --pages 2,10` (headless).
