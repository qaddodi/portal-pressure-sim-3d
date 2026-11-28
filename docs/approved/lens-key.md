# Lens key (the colour legend) stands in the teaching card

Owner, 28 Nov 2026 (iPhone, TIPS Doppler 5 and 6, "Why is the lens legend not down in the teaching card? It definitely fits. But also can drop cm/s and stuff. Need to make sure we fit those almost always", then "Need to fix everywhere").

Traits, in order tried (`dockKey`, src/scene/labels/key-dock.ts):
1. The key's full words, one line, beside the nav pill in the card's foot.
2. Two rows (title row over its swatches) in the pill's row, where the swatches fit one row.
3. The swatches' short names, where it has them.
4. Without its unit ("Velocity cm/s" becomes "Velocity"). The figure's reading labels then say the unit themselves (`keyLean` in the labels store), so it is never said nowhere.
5. Without its name too, for a key of named swatches only ("Hepatopetal / Reversed"). A ramp (a bar) always keeps its name.
Only then a row above the card.

Root cause: the dock judged only the full words against a room measured from the planner's 190 px pill, while the pill is drawn about 172 px (`PHONE_PILL_DRAWN`), so a key a few px too wide went above the card. `tests/key-fits-card.test.ts` counts the keys outside the card over every deck, slide, lens and size; its known list may only shrink.

## 28 Nov 2026, the 1280 x 720 window (the ten-out-of-ten plan, move 4)

Found by `tests/key-fits-card.test.ts` walking the twelve core talks on every screen: on a 1280 x 720 Mac window the ramp keys (Pressure, Flow, Heat, Drop, Since) all stood over the nav pill, outside the card, 324 of 3,078 core keys, because the card's foot padding (24 px) was 0.4 px short of the key (22.4 px) plus the 2 px clearance. The clearance is now 1 px at the least (`CARD_FOOT_GAP_MIN`): the key keeps its place in the card's foot, 1.6 px above the edge, and its own bottom padding (4 px) stands inside its box, so what is drawn is 5 px clear. No other screen moves (every other screen had 2 px or more).
