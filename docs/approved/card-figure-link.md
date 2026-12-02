# The card and the figure point at each other (rec 84, approved 1 Dec 2026)

Mohammad approved every rec of the Opus first-principles card review (1 Dec 2026, relayed by the coordinator: "all parallel"; RECS `/mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md`). Rec 84 offered two options; the recommended one is built.

**Rec 84, option 1: the figure's existing pick highlight.** "Pointing at a station on a card lights that vessel on the figure with the highlight a vessel pick already uses (`scene/highlight.ts`), and pointing at a vessel on the figure marks its station on the pinned charts. The camera never moves. On touch, press and hold."

## Traits
- Card to figure: the pointer over a station name (Mac), or a finger pressed and held on it for 380 ms (touch, the figure's own hold), lights that station's vessels with the pick's own highlight: the vessel's glow in its own tone, fading at the vein's two ends, eased in and out (`Highlight.point`). It sits beside the pick and never replaces it: the picked vessel stays picked and lit, no card opens or closes, and the camera never moves. The cava turns whole while it is pointed at, as a pick makes it.
- Figure to card: the vessel under the pointer on the figure (Mac) and the picked vessel (any screen) mark every word that names them on the cards on screen. The mark is the word's letters taking the accent tone, eased (`--d-small`). Nothing else changes: no glow, no chip, no underline, no change of size, weight or place.
- One code path for every card: every slide card (the chart text layer). Linked words: Pressure along the circuit's stations (Gut, PV, Pre-, Intra-, Post-, HV, IVC; RA is a chamber, not a vessel), the HVPG and PPG ladder's stations, the flows bar's parts (Portal vein, Hepatic artery, each shunt route by its vessels), and Across the lobule's Portal tract and Central vein. One key per station on every card, so the lobule's Central vein and the profile's Post- mark each other.
- A name drawn on a flows segment lights its vessels but is never retinted. The accent on a segment's own colour measures 1.2 to 4.3 contrast across the five looks (1.2 to 2.2 for most), under the 3:1 a word needs. The same part named under the bar is marked.
- Code: `src/ui/charts/link.ts` (keys, vessels, store), `src/ui/charts/link-wire.ts` (listeners), `TextShape.link`, `FigureIntent.pointed`. Test `tests/card-figure-link.test.ts`.

## Not in it
- The Tests menu's own profile pane (Tests is not touched until he is happy with the widgets, 1 Dec 2:38 PM).
- In the lobule and sinusoid views the body's vessels are not on screen, so pointing lights nothing there.

## Rejected
- Option 2 (only the vessel's label on the figure changes tone).

> The last-change line (rec 83, gallery and pinned cards only) was deleted with the widget cards, 2 Dec 2026.

