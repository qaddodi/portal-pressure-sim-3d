# Approved: the Doppler card (Tests > Doppler), mock Q (25 Nov 2026)

Reference: `/mnt/project-files/doppler-card-mocks-25nov/round-3/Q.png` (contact sheet `doppler-mocks-3-sheet.png`, parts sheets `top-parts.png` and `bottom-parts.png`; the node render is `round-3/render.mts`). Picked by Mohammad, 25 Nov: "Q".
Complaint it answered: "This card needs some minimalism and elegance" (iPhone, 8de0ca39), then "the bottom tiles suck, I don't like the bar, it needs to look cleaner, and the top bar with selections needs a cleaner look".
Today's card is the base ("Today is better"): the tab strip, the spectrum, its reading strip and its foot line are unchanged. Only the selection row and the figures change. Tests card only: a slide's data card keeps its own strip and gauge.

Traits (keep every one):
- Selection row: the vessel is its name (16 px, 600) with a chevron right after it, no box and no border (the select is as wide as the chosen name, measured in code, so it never depends on `field-sizing`); the display is the one raised control the app already allows (Spectrum, Color, Variance: the chosen word full ink on the raised cell, the others in the third ink, every word 600 so a choice never moves the row, the change eases); ⇅ and the sweep window are quiet words in the third ink (⇅ in full ink while it is on); the clock is one ink.
- Figures: ruled rows, name left (14 px, 500, third ink) and number right (16 px, 600, with a 12 px unit), a hairline above each row, two columns of three rows (Speed, Max, Trough | Pulsatility, CI or RI, Usual speed); no rules between the columns, no tile, no bar. A stent's three places take the same rows; the chosen one is told by weight.
- The usual speed is words in the last row ("15 to 40", "≥30"), quiet (14 px, 500, third ink); it fades with the range.
- Three rows of 24 px always, so the card's height does not depend on how many figures a vessel has. A short window (under 700 px high: a small phone, a phone on its side) has three columns and two rows, no units, no usual-speed row.

Differences from the picture (told in the push report): the raised control keeps today's width and padding (the picture's was 35 px wider and would not fit a 375 px phone beside the two small controls); the chosen display word keeps weight 600 like the others; rows are 24 px (the picture's were 25); a stent's chosen place is told by weight (nothing marked it before); the clock is one ink (it showed the leftover toward/away gradient as blue).

Rejected (same sheets, never rebuild): round 1 (A Quiet, B The reading first, C The instrument face): "None, hate the bar"; round 2 (D The reading first, E The instrument face, F The ledger): "Not good. Today is better but the bottom tiles suck. I don't like the bar and needs to look cleaner"; round 3's P (Words + five figures) and R (The name as title + one line). Also rejected as a look: the range bar (track, band and mark) under Speed, and the spectrum drawn as bars.

Tests: `tests/doppler-card-q.test.ts` (the pane renders with the usual-speed row and no gauge on the Tests card, a slide keeps its gauge; our stylesheet decides every property it sets on a laptop, a phone and a tablet at the side; three fixed rows).
Code: `src/ui/tests/doppler/doppler-card.css`, `DopplerPane.tsx` (`dop-usual`), `model.ts` (`usualSpeed`).
Since 3 Dec (review R4 and R6, `docs/approved/instruments-own-look.md`): `doppler-card.css` is the instrument's whole look, both faces (`dop-tests`, `dop-slide`), and no other sheet names its classes. The display is the one `Seg` at its own height (`--hit`), still at today's width; ⇅ and the sweep window are full taps with no fill. The spacing that sat off the 4 px scale snapped to it (listed there).

## A slide's Doppler card has no title (28 Nov 2026)

Mohammad, 28 Nov: "Doppler instrument card in slides doesn't need a title tbh just it maximize the monitor area". Slides only (the Tests card is above and unchanged).
- The heading ("Doppler, main portal vein" and the dataTitle of a slide) is no longer drawn. It stays in the page for a screen reader and leaves the flow (`.pz-dh.dt-off`; a card with no readings in the row drops the row whole, `.off`, as the Gut to Heart card did).
- A card whose header row holds readings (28 of the 41 Doppler slides) keeps the readings, now centred.
- The monitor is as much taller as the row was deeper with its title (`--dh-freed`, written by `TilesHead` before the first paint, on every layout, a phone on its side too). The card's own size never changes.
- Code: `src/ui/cards/TilesCard.tsx` (TilesHead), `src/ui/tests/doppler/doppler-card.css` (`.dop-slide .dop-box`; the title rule `.pz-dh.dt-off` stays in `src/ui/css3d-over-2d.css`). Test: `tests/doppler-no-title.test.ts`.

## A slide's Doppler card has no head row either (4 Dec 2026)
Mohammad, 4 Dec (iPhone, Portal day 2/9): "wtf is this data card with too much space above it AND control panel!?????? ... Who agreed to this?" Nobody did: the 28 Nov rule above (no title, the monitor takes the room) stands.
- How it came back: on 2 Dec (baa687716, Tests > Doppler M5) the vessel's native select became the VesselMenu button; the slide rule that hid a head holding only a select (`.pz-tool .dop-head:not(:has(> :not(select)...))`) stopped matching, so every slide's Doppler card drew the vessel row ("Portal vein" and a chevron, or the name alone once the back had set a choice, eff36b2e9 rec 13) above its monitor. On 3 Dec 6eae91ed2 (R4) dropped that rule and sized the row to a full tap (`.dop-slide .dop-head { min-height: var(--hit) }`). The row and its gap were 54 px on touch (44 + 10), 46 px with a mouse, added over a monitor whose height is fixed, so the card stood that much taller. 36 slides in 11 talks.
- Now: `DopplerPane` draws no head when `slide` is set; the slide sets its own vessel and display. The card settings flip went the same day (card-headers.md, rule 5). The Tests card's head is unchanged.
- Test: `tests/slide-card-no-head.test.ts` (the pane rendered as a slide renders it, both ways; the Tests card keeps its head; FibroScan, scope and ascites slide faces have none).

## The vessel's name never cuts: the abbreviation when the full name has no room (4 Dec 2026)
Mohammad, 4 Dec (iPhone, Tests > Doppler showed "Common h..."): "When there is no space for the name of the vessel in the drop down selector it should use abbreviated name CHA RHA RPV RHV etc etc etc".
- The button shows the full name when the row leaves it room, else the vessel's one abbreviation (the probe table's `short`, `doppler-tables.copied.js`, which the strip and foot also read). Never an ellipsis, never cut. The open list keeps the full names.
- The room is the row's width less the display and the two tools (their widths never depend on the name), read before the first paint and on every resize (`VesselMenu.tsx`); the rule is `vesselLabel` in `vessel-groups.ts`.
- Abbreviations changed with it: the common hepatic artery is CHA (was HA, in the foot too), the paraumbilical vein PUV C3 (was "Paraumb. C3", 100 px, wider than an iPhone 18 Pro leaves).
- At the narrowest card (a sideways phone's card dragged to 320 px) not even the abbreviation fits beside the display and tools: the row wraps there, the vessel takes its own line (full name when it fits) and the controls keep the right edge below. At every default device width the row does not wrap.
- Test: `tests/vessel-label-fits.test.ts` (every vessel at every row width from 296 px, the narrowest card's row, to 1200).
