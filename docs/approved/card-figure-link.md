# The card and the figure point at each other (rec 84, approved 1 Dec 2026)

Mohammad approved every rec of the Opus first-principles card review (1 Dec 2026, relayed by the coordinator: "all parallel"; RECS `/mnt/project-files/reviews/2026-12-01-cards-opus-first-principles/RECS.md`). Rec 84 offered two options; the recommended one is built.

**Rec 84, option 1: the figure's existing pick highlight.** "Pointing at a station on a card lights that vessel on the figure with the highlight a vessel pick already uses (`scene/highlight.ts`), and pointing at a vessel on the figure marks its station on the pinned charts. The camera never moves. On touch, press and hold."

## Traits
- Card to figure: the pointer over a station name (Mac), or a finger pressed and held on it for 380 ms (touch, the figure's own hold), lights that station's vessels with the pick's own highlight: the vessel's glow in its own tone, fading at the vein's two ends, eased in and out (`Highlight.point`). It sits beside the pick and never replaces it: the picked vessel stays picked and lit, no card opens or closes, and the camera never moves. The cava turns whole while it is pointed at, as a pick makes it.
- Figure to card: the vessel under the pointer on the figure (Mac) and the picked vessel (any screen) mark every word that names them on the cards on screen. The mark is the word's letters taking the accent tone, eased (`--d-small`). Nothing else changes: no glow, no chip, no underline, no change of size, weight or place.
- One code path for every card: gallery, pinned and slide cards (the chart text layer). Linked words: Pressure along the circuit's stations (Gut, PV, Pre-, Intra-, Post-, HV, IVC; RA is a chamber, not a vessel), the HVPG and PPG ladder's stations, the flows bar's parts (Portal vein, Hepatic artery, each shunt route by its vessels), and Across the lobule's Portal tract and Central vein. One key per station on every card, so the lobule's Central vein and the profile's Post- mark each other.
- A name drawn on a flows segment lights its vessels but is never retinted. The accent on a segment's own colour measures 1.2 to 4.3 contrast across the five looks (1.2 to 2.2 for most), under the 3:1 a word needs. The same part named under the bar is marked.
- Code: `src/ui/charts/link.ts` (keys, vessels, store), `src/ui/charts/link-wire.ts` (listeners), `TextShape.link`, `FigureIntent.pointed`. Test `tests/card-figure-link.test.ts`.

## Not in it
- The Tests menu's own profile pane (Tests is not touched until he is happy with the widgets, 1 Dec 2:38 PM).
- In the lobule and sinusoid views the body's vessels are not on screen, so pointing lights nothing there.

## Rejected
- Option 2 (only the vessel's label on the figure changes tone).

# The last change, kept faintly (rec 83, approved 1 Dec 2026)

Same approval ("all parallel", every rec yes). **Rec 83, option 1 (recommended): gallery and pinned cards only.** "Each live chart keeps the patient as they stood before your last change (a slider, a treatment, a preset) as the faint dotted line Compare's Then already draws (your P1), fading to nothing when you make the next change or after a few seconds. Compare's pinned moment wins when there is one, so there is never more than one earlier line." On a slide the card shows that slide's values (rule 11), and a slide already glides from the one before.

## Traits
- Every gallery chart that draws Compare's pinned moment takes the last change the same way: Pressure along the circuit (P1) as its dotted earlier line named "Before", and the Pressure and flow plane as its stop and trail named "Before" (its stop, trail and name fade with the Pressure card's own fade, one source: `src/ui/charts/before-fade.ts` over `widgets/last-change.ts`; the card's height is unchanged). Then and now keeps its own empty line and Pin this moment (rec 86).
- Slides are not included. Under option 1, a slide's card shows that slide's values (rule 11).
- The line is the patient as the cards printed them just before the change: a setting or treatment (Treat, sliders, every learner change with history) or a patient loaded.
- It eases in (400 ms), holds 4 s, and fades to nothing (opacity to zero). A slider dragged, or changes under 0.7 s apart, are one change: the line keeps the state before the first and holds from the last.
- The next change: the line shown fades out from where it stands, and the new one eases in after it. Two earlier lines never show at once.
- A pinned moment in Compare wins and stands at full, as before.
- Code: `src/ui/widgets/last-change.ts` (timing), `widgets/live.ts` `useLastChange`, `ProfileCard` `beforeFade`, `params.ts` `onBeforeChange`. Test `tests/last-change-line.test.ts`.

## Rejected
- Option 2 (cards and slides), option 3 (no).
