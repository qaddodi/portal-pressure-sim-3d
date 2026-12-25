# Glass (the one frost under cards, menus, pills and sheets)

Reference commit: efe8eba32 (19 Nov 2026), `src/ui/glass.css`. The rule and its three states are in that file's header; `tests/glass.test.ts` holds the sites.

## His words
- 19 Nov 2026: "blur doesn't work for the menus, the UI and the cards; make it work and unified".
- 1 Dec 2026: with Blur effect off the card keeps the same 66 percent tint, never an opaque or black box. (Superseded 20 Dec.)
- 20 Dec 2026: "No blur makes things faded also black glitch. Need to be better. No blur = either very faint fade or no fade at all. Including menus". Blur off is now the solid surface on every glass box and the slide pill's face, the same fill as reduced transparency and Increase Contrast.

## Traits
- The browser blurs what is behind the glass: blur 22 px, saturation 1.15, over `--glass-tint` (the surface at 66 percent). One rule, read from `data-glass`.
- Everything behind a glass is blurred: the figure and any page text under it (labels, the scope circle, callouts, the copyright line).
- Glass is never nested; a glass that holds another carries its frost on a face.

## A glass nobody can see runs no blur (22 Dec 2026)
- A box at opacity 0 or put away declares no `backdrop-filter`: the two over-figure notes while away (`data-unseen`), the top bar's and dock's faces in a talk, and the Tests layer a talk puts away. The blur is cut as the fade ends and is back the moment the fade in starts, so nothing looks different. A new glass that waits unseen wears `data-unseen`.

## Rejected
- GPU glass (review P10-03, 3 Dec 2026, 7:09 PM ET): blurring only the figure in the post pass under each card, in place of the browser blur. He picked "Keep today's glass".
  Why it was offered: an estimated, unmeasured 0.5 to 1.5 ms a frame on iPhone Pro / Pro Max (1 to 2 ms on a Mac in Chrome), only while the figure moves.
  What it would have changed: page text under a card shown sharp through the tint, and the blurred patch a frame behind the card's edge during glides and zoom.
  Mock: project files `mocks/2026-12-04-gpu-glass/` (gpu-glass-sheet.png, README.md). Do not rebuild it without his say.

## Words on glass (4 Dec 2026, his overnight rule A; C-05)
- The glass is unchanged (66 percent, 22 px). Only the third ink on a glass box (and the slide pill's face) is deeper in the dark looks: `--glass-ink-3`, the third ink a fifth of the way to the text ink, 4.8 : 1 over the darkest organ under the frost (it was 4.0 in Dark and Navy). The light looks keep their third ink. `src/ui/glass.css`; `tests/colour-roles-everywhere.test.ts`.
- Rejected: raising the frost to about 74 percent (B), which departs from this sheet.

## A stronger frost over the lobule and the sinusoid (9 Dec 2026, his "do all 5 yes", capture 9369d93e)
- Over the Lobule and Sinusoid views the frost is 78 percent (everywhere else 66, unchanged): their strands are tall bright bars that stood as vertical stripes behind a card's words (history stops, the lobule slides).
- One rule: the shell writes `data-fig-view` on the root (src/ui/shell/frost-by-view.ts); `src/ui/glass.css` registers `--pz-frost` and sets it for those two views, eased over --d-surface with the view's change. Blur stays 22 px.
- Then the one place the frost departed from the 66 percent above (a second is below); the 74 percent everywhere (B) stays rejected. Test: tests/frost-by-view.test.ts.
- The frost is set on the glass boxes (`[data-glass]`, the slide pill's face, the dock's face), not on `:root`, so easing it never restyles the page. Each of those boxes also derives `--glass-tint` from its own `--pz-frost` (`app-03-layouts.css`): a custom property is resolved where it is declared, so the root's tint is always 66 percent, and a box that only set `--pz-frost` painted 66 (the 78 was lost 16 Dec, restored the same day). Rule, held by `tests/glass-frost-derive.test.ts`: whatever sets `--pz-frost` derives `--glass-tint` on the same selector. The ease of the frost is declared at no weight (`:where`) so a box's own transition (a toast's fade) wins; a box with its own transition snaps to 78 instead of easing.

## Over an open test screen (22 Dec 2026, his pick "Frost them more")
- A menu, sheet or dialog that sits over the open Tests card is 88 percent; everywhere else is unchanged. The black scope, Doppler and FibroScan pictures behind it left words at 2.9 : 1 in Soft and 3.3 : 1 in Dark (at 88: at least 5.0 and 5.5 on a phone).
- A sheet covers the card; a floating box is marked only when the two overlap (`markOverScreen`, src/ui/shell/frost-by-view.ts, writes `data-over-screen`). Test: tests/frost-by-view.test.ts.

