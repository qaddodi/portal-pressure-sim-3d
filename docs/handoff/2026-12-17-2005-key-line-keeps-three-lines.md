# key-line-keeps-three-lines

Logged: 18 Dec 2026. The commit that adds this file is the push.
Status: pushed, not yet seen

**Problem:** after ecd12d6d2 (two lines under headings) real pages of Ten years rose 282 to 303 mm blank, Ascites 283 to 311, Variceal bleed 166 to 231 (voids of 20 mm or more per column, last page left out, cached figures, `scripts/notes-proof`).
**Fix:** `LEAD_HERE_LINES` back to 3 in notes-pages.ts (a heading's key line, when it breaks at a foot, keeps three lines here). The body-words rule stays at two lines. Real pages now: Ten years 277, Ascites 283, Variceal bleed 210, Tips-complete 269, Next-bleed 188, Where-resistance 117, Carvedilol 249, Circulation 67, Encephalopathy 0. Still worse than before ecd12d6d2: Variceal bleed (166), Hvpg 179 to 219 and one more page, Next-bleed 174 to 188 against the tip; a follow-up has to find those causes (not the key line, the word split, the plate-beside minimum, a re-split continued answer or the Ask split: each tried alone, none moved Hvpg).
**To test:** `npm run notes-pages -- --talks ten-years,ascites,variceal-bleed,hvpg --pages all --device letter`.
