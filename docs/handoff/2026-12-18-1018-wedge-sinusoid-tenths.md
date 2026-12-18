# wedge-sinusoid-tenths

Logged: 18 Dec 2026 10:18 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the printed notes' HVPG "The wedge in cirrhosis" page showed "WHVP 18 mmHg" and "Sinusoids 18" (and "18 mmHg" twice in the words), so the two read as one number. His words: "those should be decimal 18.something to show that they're different".
**Fix:** root cause is the paper rule that prints every pressure whole (tokens.ts paperWholeKey), applied to a slide whose whole point is two nearly equal readings. One rule now, `TENTHS_PAIR` (whvp, sin): where one line, one figure or one readout block prints both, paper keeps each to a tenth. Words (`plainText`, handout `markersHTML`, `reading`), figure names (`tenthsNames` in figures/svg.ts) and readouts (notes-readouts.ts). Every other pressure stays whole; the app is unchanged. It reaches the HVPG wedge slide and the Lobule schistosomiasis slide (the only two lines that set both side by side). The two whole-number guard tests allow exactly that pair.
**Not proven:** the figure labels are pinned by a unit test on the name function, not by a render (no renders until he says). The figure's "Portal venule" and "Central vein" numbers stay whole.
**To test:** open the printed notes of the HVPG talk, page with "The wedge in cirrhosis": the words and both figure names read to a tenth (for example 18.2 and 17.9). Or `node --test tests/paper-stations.test.ts tests/paper-pressures-whole.test.ts`.
