# Sliders (one row everywhere)

Approved 1 Dec 2026: **U1, "One line"** (mock `/mnt/project-files/mocks/2026-12-01-sliders/U1-light.png` and `U1-dark.png`; built against it in `side-by-side-U1-vs-built-*.png`).

Owner's words (1 Dec 2026): "the sliders should be unified across the app (cirrhosis slider etc. etc.) these look different i don't know why. and no need to span the entirity of the card; we should think of unifying how long those sliders are." Then his pick: "U1".

Traits:
- One row: the name at the left (12 px, `--text-2`), a track of one fixed length, 140 px (`--len` in `slider-row.css`), and the value at the right (14 px, 600, tabular). Never the card's width.
- The row is 44 px tall at least; a hairline between rows of one card. A name too long for its column wraps to two lines; the row stays 44 px.
- Track, fill, dot (32 px box, 22 px dot on touch), held ring: the shared `.range-wrap` (app-02-controls.css), unchanged. A slide's what-if keeps its start ring; Settings keeps the green normal band.
- One code path: `src/ui/controls/SliderRow.tsx` + `src/ui/styles/slider-row.css`. The liver and vessel cards (ActionCard), the IR TIPS editor (StentPanel), a slide's What if (SlideControls), Your guess (InteractControls) and Settings > Advanced all draw it. `tests/slider-always-wrapped.test.ts` fails if an `<input type="range">` is written anywhere else.

Gone with it (told to the owner in the push report): the icons beside slider names, the visible stage ticks under Cirrhosis (their words stay in the screen-reader description), the What if's end words ("Low", "High"), and the value-above-track layout of Settings.

Rejected (1 Dec 2026): U2 stacked (220 px track, end words), U3 number first (20 px value), U4 ladder (numbered rungs under the track).
