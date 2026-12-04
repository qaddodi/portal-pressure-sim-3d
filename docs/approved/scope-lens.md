# Scope lens (the round endoscopic view on the figure, beside the varices' ring)

Approved look: mock C1 (6 Nov 2026, "C1 is perfect"); placement and motion in `docs/labels-callouts.md` (the scope ring and its lens).

RULED 4 Dec 2026, 8:42 AM ET (iPhone, Variceal bleed 2/21): "That [X] is hideous. Just remove it. It's obvious if we click or tap outside the scope view closes", then "Shit it doesn't. It should close if I tap or click outside".

Traits now:
- No close button on the lens, on any deck, slide, lens or device. Nothing replaces it.
- A tap (touch) or click (mouse, main button) anywhere outside the lens shuts it: on the figure, a card, the slide bar. The tap still does its own job there. It glides shut into its ring as before (D_SMALL).
- A drag, a pinch or a turn of the figure does not shut it (a press that moves more than 8 px, or any press while a second finger is down).
- A tap on the lens itself and on its ring keep their own buttons (the lens shuts, the ring opens or shuts it).
- A card zoom parks it (4 Dec, 10:19 AM ET: "when i zoom a card in the scope view little out pop goes away which is good, but when i zoom back out the scope view should come back"): while a card is zoomed the lens and its cone ease out (like the figure's names) and the lens stays open; when the zoom ends they ease back in. The tap that zooms a card, or puts the zoom back, never shuts it; any other tap outside still does, and a lens shut that way stays shut.
- Escape shuts it on a Mac in a talk, after the black screen and an enlarged card and before the talk ends.

Cause of "it doesn't close": the outside tap was read from `click`, and the figure's canvas cancels its touchstart (scene/gesture/controller.ts, against iOS's loupe), so on an iPhone and an iPad a tap on the figure never sent a click. Cards and the slide bar were also left out on purpose. Now it reads pointer events (`src/ui/scope/scope-tap.ts`).

Code: `src/ui/scope/ScopeLens.tsx`, `src/ui/scope/scope-tap.ts` (cardZoomUp, tapShuts), the `body[data-card-zoom]` rules in `app-11-deck-visuals.css` and `deck-ui.css`, `src/ui/deck/useDeckInput.ts` (Esc). Test: `tests/scope-lens-no-close.test.ts` (fails if a close button, its class or its style returns, or if the tap is read from click again).

Rejected: the X close button (`.pz-lens-x`, CloseX, 3 Dec to 4 Dec 2026): "hideous".
