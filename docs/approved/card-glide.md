# Card height glide on transforms only (approved by Mohammad, 4 Dec 2026: "Build the transform version")

Review: 12-prong review of 3 Dec, performance finding P10-12 ("Card height glides animate `clip-path` on a glass card, which is not composited"). He asked for a mock first ("Yes, mock it first"), then picked option 1.
Mocks: `/mnt/project-files/mocks/2026-12-04-card-glide/` (README, `png/glide-mac.png`, `png/glide-iphone-402.png`, `png/glide-iphone-440.png`, `png/cost.json`, the tools). Reference pictures here: `card-glide-mac.jpg`, `card-glide-iphone-402.jpg`.

## Traits
- **The same look as before, frame for frame.** The card grows or shrinks by the same 420 ms glide, the same ease (`ARRIVE_CSS`), the same anchors (a phone's words card keeps its foot, a centred card its middle, the rest their top), the same held height, the same word shift and the same scaled shadow plate. Only how the drawn box is cut changed.
- **How:** two windows round the card that only slide (`src/ui/cards/card-window.ts`): A carries the drawn top edge, B the drawn foot, C slides the card back so it never moves. No `clip-path` and nothing that repaints per frame.
- Mock compare: at most 0.26 % of pixels differ from the old drawing, in a band one device pixel high at the moving edge. The resting card is identical.
- At rest the windows are plain boxes (no clip, no transform): a cell zoom still stands outside its card.
- Cost in the mock (headless Chromium, CPU slowed 4x): the old glide re-rasterised the card on every frame (34 to 40 a glide); the new one only on its first (8 to 10). The iPhone saving is inferred, not measured.

## Rejected
- Leaving the clip-path glide (option 2).

## Replaced (commit behind the old look)
- The clip-path glide: `CardFrame.tsx` `reveal()` / `sink()` as of 915a19ab3 (`card.animate([{ clipPath: inset(... round r) }, ...])`).

Pinned by `tests/card-window.test.ts` (every frame of every anchor draws the old inset box; the card never moves; nothing animates clip-path).
