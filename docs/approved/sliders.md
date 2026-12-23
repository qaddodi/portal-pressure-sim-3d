# Sliders (one row everywhere)

Approved 1 Dec 2026: **U1, "One line"** (mock `/mnt/project-files/mocks/2026-12-01-sliders/U1-light.png` and `U1-dark.png`; built against it in `side-by-side-U1-vs-built-*.png`).

Owner's words (1 Dec 2026): "the sliders should be unified across the app (cirrhosis slider etc. etc.) these look different i don't know why. and no need to span the entirity of the card; we should think of unifying how long those sliders are." Then his pick: "U1".

Traits:
- One row: the name at the left (12 px, `--text-2`), a track of one fixed length, 140 px (`--len` in `slider-row.css`), and the value at the right (14 px, 600, tabular; on a slide on a screen taller than 900 points both grow, type.md "A lecture room"). Never the card's width.
- The row is 44 px tall at least; a hairline between rows of one card. A name too long for its column wraps to two lines; the row stays 44 px.
- Track, fill, dot (32 px box, 22 px dot on touch), held ring: the shared `.range-wrap` (app-02-controls.css), unchanged. A slide's what-if keeps its start ring; Settings keeps the green normal band.
- One code path: `src/ui/controls/SliderRow.tsx` + `src/ui/styles/slider-row.css`. The liver and vessel cards (ActionCard), the IR TIPS editor (StentPanel), a slide's What if (SlideControls), Your guess (InteractControls) and Settings > Advanced all draw it. `tests/slider-always-wrapped.test.ts` fails if an `<input type="range">` is written anywhere else.

Gone with it (told to the owner in the push report): the icons beside slider names, the visible stage ticks under Cirrhosis (their words stay in the screen-reader description), the What if's end words ("Low", "High"), and the value-above-track layout of Settings.

Rejected (1 Dec 2026): U2 stacked (220 px track, end words), U3 number first (20 px value), U4 ladder (numbered rungs under the track).

## The row owns how a slider behaves (controls review C2, 2 Dec 2026)

Owner's pick (2 Dec 2026): **A, "Tap the value for − and +"** (the controls review, `/mnt/project-files/audits/controls-2dec/`). A tap on the value lays − and + over the track, in the same 140 px (they crossfade; nothing moves), for a step at a time; they fold back after `STEPPER_IDLE_MS` (4 s) untouched, on Escape, or on a second tap of the value. Rejected: B, stops on the track; C, leave it.

A site gives the range (`min`, `max`, `step`), the value, how a value reads (`show`, and `say` when the spoken words differ) and what a move does (`onValue(v, first)`). The row keeps the rest, so no site writes it again: the value under the finger while it is held; one History entry per gesture (`first` is true for the first move of a drag, a key press or a run of − and +); the held look on a finger (`.held`); keys from the gesture table (an arrow a step, Shift with an arrow ten, Page a tenth, Home and End the ends; `keyValue` in `surface/gesture.ts`); the whole 44 px row height to press. `tests/slider-row.test.ts`.

## A finger anywhere on the track (07 interactions I-05, 3 Dec 2026)

Not a new look: it makes "the whole 44 px row height to press" true on an iPhone and iPad. A native range moves there only from its thumb, so the row's track takes a finger or a pen itself (`controls/finger-track.ts`, through the one press-and-drag of a track, `surface/gesture.ts` `scrub`): a press anywhere on the 140 x 44 px track sets the value from where it lands, a press within `gripReach` of the dot takes the dot where it is (no jump), and it follows until let go, past the ends too. A mouse keeps the browser's own range. `tests/slider-finger.test.ts`.
