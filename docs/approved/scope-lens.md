# Scope lens (the round endoscopic view on the figure, beside the varices' ring)

Approved look: mock C1 (6 Nov 2026, "C1 is perfect"); placement and motion in `docs/labels-callouts.md` (the scope ring and its lens).

RULED 4 Dec 2026, 8:42 AM ET (iPhone, Variceal bleed 2/21): "That [X] is hideous. Just remove it. It's obvious if we click or tap outside the scope view closes", then "Shit it doesn't. It should close if I tap or click outside".

Traits now:
- No close button on the lens, on any deck, slide, lens or device. Nothing replaces it.
- A tap (touch) or click (mouse, main button) anywhere outside the lens shuts it: on the figure, a card, the slide bar. The tap still does its own job there. It glides shut into its ring as before (D_SMALL).
- A drag, a pinch or a turn of the figure does not shut it (a press that moves more than 8 px, or any press while a second finger is down).
- A tap on the lens itself and on its ring keep their own buttons (the lens shuts, the ring opens or shuts it).
- A card zoom parks it (4 Dec, 10:19 AM ET: "when i zoom a card in the scope view little out pop goes away which is good, but when i zoom back out the scope view should come back"): while a card is zoomed the lens and its cone ease out (like the figure's names) and the lens stays open; when the zoom ends they ease back in. The tap that zooms a card, or puts the zoom back, never shuts it; any other tap outside still does, and a lens shut that way stays shut.
- A slide change shuts it the same way (25 Dec, his "Fix the ten and do A, B and C"): it glides into its ring in D_SMALL with the picture and caption it had, never cut. On a slide that opens it by itself it comes in with the names, about 1.1 s after the press (it was 1.6 s).
- Escape shuts it on a Mac in a talk, after the black screen and an enlarged card and before the talk ends.

RULED 4 Dec 2026, 12:30 PM ET: "the labels on the small scope should look better somehow; fix and more look like the labels we use you know style wise".
- The caption at the lens's foot ("Small varices · banded", "Large varices · bleeding", "No varices") is set exactly as a figure name: sentence case, no tracking, the names' size (12 px on a phone to 14 px on a laptop), weight 600, the names' quiet ink and the letter halo (`-webkit-text-stroke`), on every look, deck and device. One rule: labels.css `.lb .lb-name, .lb-word`; the sizes and ink are type.ts `typeVars` and `lookVars`, as the label layer's. Its place is unchanged.
- Its lines (capture review 94f3447, item 6, c8f4a8feb): one line when it fits the disc's foot; else two, broken at the " · " (the dot goes); never broken by the browser and never past the disc's edge. A lens squeezed small takes them higher; only when they cannot fit, one line under it (scope-caption.ts placeCaption).
- Rejected: tracked uppercase in --text with a soft text-shadow (6 Nov to 4 Dec). Side by side: /mnt/project-files/scope-caption-4dec/side-by-side-4x.png. Test: `tests/scope-caption-type.test.ts`.

Cause of "it doesn't close": the outside tap was read from `click`, and the figure's canvas cancels its touchstart (scene/gesture/controller.ts, against iOS's loupe), so on an iPhone and an iPad a tap on the figure never sent a click. Cards and the slide bar were also left out on purpose. Now it reads pointer events (`src/ui/scope/scope-tap.ts`).

Code: `src/ui/scope/ScopeLens.tsx`, `src/ui/scope/scope-tap.ts` (cardZoomUp, tapShuts), the `body[data-card-zoom]` rules in `app-11-deck-visuals.css` and `deck-ui.css`, `src/ui/deck/useDeckInput.ts` (Esc). Test: `tests/scope-lens-no-close.test.ts` (fails if a close button, its class or its style returns, or if the tap is read from click again).

Rejected: the X close button (`.pz-lens-x`, CloseX, 3 Dec to 4 Dec 2026): "hideous".
