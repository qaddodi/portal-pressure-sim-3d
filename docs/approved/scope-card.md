# Scope card (the endoscope's data card on a slide)

Approved 28 Nov 2026: option A, "disc fills the card" (mock: /mnt/project-files/scope-card-mocks/scope-card-options.png).

Owner's words: "the scope instrument card sucks. Needs to use the whole space for the render please. Why so many numbers and buttons wtf". He chose A: the round picture fills the card's width; the grade ("Large", in its colour) and the red signs ("Red wale", red; "None" quiet) are the only words, in the card's top corners.

Traits: no "Endoscopy" title row, no HVPG tile, no zoom button, no readings grid, no Band button, no EUS-PPG button on the slide card (they stay in the Tests card). A slide with `readings` (Insufflation 5) keeps its three pressures in one row under the picture, because the slide teaches them.
Code: `ScopeView fill` (src/ui/tests/endo/EndoPane.tsx), `scopeFills` (CardLayer.tsx), asked at the card's width in ToolCardBody `Instrument`. Test: tests/scope-fills-card.test.ts.
Rejected: B full bleed (needs the shader drawn square), C disc with a ruled line (not chosen).

## One size, and what was ruled (28 Nov 2026)

- Mohammad: "Every scope card now has a different height... One size. All the time", then "Not even centered and... the scope render increases in size like a glitch and clips out of its card". Cause: the picture was asked at the card's width read after the card landed, so the card grew under its height lock and the disc was cut off.
- Now: the picture is `scopeSide(w, h)` (30% of the screen's height, inside its width; 253 px on a 390x844 iPhone), known at the first render and never measured. Three fixed rows on every scope slide: the grade (left) and red signs (right) above, the whole round picture centred, below it the position line or, on a slide with `readings` (Insufflation 5), the three pressures. No word lies on the picture. Test: tests/scope-fills-card.test.ts.
- Ruling: he stopped at the scope. The other instrument cards keep their sizes (the table in layout/card-size.ts); no per-kind or all-card height is built. Measured at iPhone, the quick walk showed heights differing inside a kind (path 296-343, curve 207-316); he declined the full walk to fix them.

## Words beside the picture (1 Dec 2026)
- Mohammad on the pinned Endoscopy card: "lots of wasted space". Option taken: "Words beside the picture" (recommended; the coordinator built it on his fewer-questions rule). Rejected for now: a bigger disc filling the width (much taller card), a narrower card.
- Where the slide card's width less 36 px padding and the disc leaves 2 x (76 + 12) px (layout/card-size.ts scopeBeside: 1440 and larger Macs, an upright iPad), the grade stands left of the disc and the red signs right of it, against the disc and centred on its height; the head line goes, so the card is shorter. Phones, 1280 Macs and an iPad on its side keep the head line. Slide card and widget are one markup (ScopeView fill).
- The beside rule at a card's own width (card-size.ts scopeFit) is the slide card's only; the widget cards that held it narrower were deleted 2 Dec 2026.

## Its own sheet (3 Dec 2026, review R4)
- The card's look moved from `src/ui/styles/scope-card.css` (deleted) to the instrument's sheet, `src/ui/tests/endo/endo.css` (`.endo[data-fill]`, `.endo-fhead`, `.endo-stage`, `.endo-ffoot`), values unchanged: the foot row 36 px, the pressures' names 12 px and wrapping in three equal columns.
- Root cause fixed in the move: a grid rule on the host (`.pz-tool[data-kind=scope] .pz-inst`) put the head and the foot in one cell on an iPhone, so the red signs lay over the pressures. The host now sets the box only, and the card is the three rows above. Its height can differ from the broken one by that overlap.
- In the Tests card EUS-PPG is now a text button beside Band (EVL) (`docs/approved/instrument-layout.md`); the slide card still has none.

## Words that say what is absent (1 Dec 2026, external card review #9)
- Mohammad asked for the external reviewer's report to be fully fixed. The reviewer: "Two visible None labels lack immediate referents." The two words now name what they are about: the grade reads "No varices" (none at all) or "Banded" (varices banded flat under the cut-off, the bands still on the wall), and the red signs read "No red signs". Colours and places unchanged ("No red signs" stays quiet). Code: `cornerWords` (src/ui/tests/endo/readings.ts). Replaces the bare "None" of the 28 Nov sheet.

## A dark screen (22 Dec 2026)
- Mohammad, on the screen mocks (`/mnt/project-files/instrument-screen-mocks-22dec/endoscopy.png`): "C for endoscopy". Today's round view on a dark screen, as the Tests card's: the slide card's picture, words and pressures stand on `--scope-bg`, the words in the screen's light inks.
- The picture reaches 8 px into the empty corners of the word rows above and below (not beside, on a wide card), so the card's height is what it was. The lens on the figure and the Tests card are unchanged.
- Rejected: A, a side column beside a cut-corner picture; B, a large cut-corner picture. The Doppler screen stays as it was ("don't change doppler").
