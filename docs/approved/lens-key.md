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
