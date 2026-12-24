# pin reds cleared

Logged: 24 Dec 2026 12:12 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the engine pin ee314965 reached the preview (7dc9952e) the server gate was red on five files: curve-points, curve-dot-names, deck-cath-clock, notes-chart-labels and printed-case-numbers.
Each was a place where a number is typed, rounded twice or laid out by a rule with no room to spare, so a move of a few hundredths showed it.
**Fix:** by cause, each in its shared place.
- Leaking wedge (deck-cath-clock): the words read the raw gradient and the tracing the difference of the two pressures as printed (5.9 against 5.8). `src/engine/wedge-leak.ts` now gives the HVPG by the engine's own rule (`tenthGap`).
- Typed numbers retyped to the model's (printed-case-numbers, curve-points): carvedilol's title 156K to 153K, cause-treated's vignette 134K to 132K, the esophageal varix on the gastric-varices chart 9.2 to 9.1 mm,
  the bleed talk's "16%" to 15%. The Doppler talk's "near 26 cm/s up to an HVPG of 10 mmHg" still holds; the test read the flat part as the furthest point within 5% of 26, which a later bump reached at 13.5.
  It now reads the unbroken run from where the line starts.
- Dot names (curve-dot-names): next-bleed carries numbers and a key at 790 again (his 4 Dec pick), outflow names its dots at 300 and 370: seven widths to six.
- Printed chart labels (notes-chart-labels), three rules that were missing: the case's label counts a dot name's leader as a hit (`curve/frame.ts`, ncph); the case's reading has a finer grid of places when every near one
  touches something (next-bleed, "56%" on the 2.5 line); a name under the route bar may not stand on the leader of a name on a lower row (`flows/layout.ts`, gastric varices: with no clean place for three names
  the smallest route joins "Other", the bar's own rule, so the printed bar reads Paraumbilical 21% and Other 23%).
The screen-cut table is made again (one screen's cut of landmark-trials/earlytips moved).
**To test:** `node --test tests/curve-points.test.ts tests/curve-dot-names.test.ts tests/deck-cath-clock.test.ts tests/notes-chart-labels.test.ts tests/printed-case-numbers.test.ts` after `node scripts/bake-charts.mjs`.
Another engine pin (fe743f5, the peritoneum refit) is on its way from another thread: the typed numbers and the dot crowds above answer to the engine's numbers and may move again with it.
