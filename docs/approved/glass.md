# Glass (the one frost under cards, menus, pills and sheets)

Reference commit: efe8eba32 (19 Nov 2026), `src/ui/glass.css`. The rule and its four states are in that file's header; `tests/glass.test.ts` holds the sites.

## His words
- 19 Nov 2026: "blur doesn't work for the menus, the UI and the cards; make it work and unified".
- 1 Dec 2026: with Blur effect off the card keeps the same 66 percent tint, never an opaque or black box.

## Traits
- The browser blurs what is behind the glass: blur 22 px, saturation 1.15, over `--glass-tint` (the surface at 66 percent). One rule, read from `data-glass`.
- Everything behind a glass is blurred: the figure and any page text under it (labels, the scope circle, callouts, the copyright line).
- Glass is never nested; a glass that holds another carries its frost on a face.

## Rejected
- GPU glass (review P10-03, 3 Dec 2026, 7:09 PM ET): blurring only the figure in the post pass under each card, in place of the browser blur. He picked "Keep today's glass".
  Why it was offered: an estimated, unmeasured 0.5 to 1.5 ms a frame on iPhone Pro / Pro Max (1 to 2 ms on a Mac in Chrome), only while the figure moves.
  What it would have changed: page text under a card shown sharp through the tint, and the blurred patch a frame behind the card's edge during glides and zoom.
  Mock: project files `mocks/2026-12-04-gpu-glass/` (gpu-glass-sheet.png, README.md). Do not rebuild it without his say.

## Words on glass (4 Dec 2026, his overnight rule A; C-05)
- The glass is unchanged (66 percent, 22 px). Only the third ink on a glass box (and the slide pill's face) is deeper in the dark looks: `--glass-ink-3`, the third ink a fifth of the way to the text ink, 4.8 : 1 over the darkest organ under the frost (it was 4.0 in Dark and Navy). The light looks keep their third ink. `src/ui/glass.css`; `tests/colour-roles-everywhere.test.ts`.
- Rejected: raising the frost to about 74 percent (B), which departs from this sheet.
