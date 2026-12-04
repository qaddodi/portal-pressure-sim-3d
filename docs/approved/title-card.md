# Title card (approved by Mohammad, 3 Dec 2026: pick B, "Two ruled lists")

Review: UI coherence review of 3 Dec, `09-ui-coherence.md` Q10 (M4, "the title card reads as a template: accent rule, 01 02 accent numerals, tinted objectives box").
Mocks: `/mnt/project-files/mocks/2026-12-03-title-card/` (README, `title-card-mac.png`, `title-card-iphone-402.png`, `title-card-iphone-440.png`; option B is `B` in `tools/build.mjs`).
Reference pictures here: `title-card-mac.jpg`, `title-card-iphone-402.jpg` (Today, A, B, C; Light and Dark). He picked B on the card "Which title card should the talks open with?".

## Traits
- The talk's name stands alone: **no hairline under it** (the accent rule is gone on every screen).
- The outline counts **1, 2, 3** (not 01, 02, 03), in the quiet ink (`--text-3`), same face and size as before; the rows stay ruled.
- The objectives sit **on the card itself**: no tint, no ring, no inner corner, no padding of their own. Each objective is a **ruled row** like the outline's (hairline between rows, none above the first), **no ticks**.
- Both heads ("Outline", "By the end you can") keep their caps and the plain hairline after them.
- **No accent anywhere on the card.** Layout, widths, type sizes and the "Outline and objectives" heading are unchanged; the card is shorter by what the box and the hairline took (Mac 542 to 470 px, iPhone 18 Pro 548 to 532, Pro Max 554 to 538).
- The built card is pixel-identical to mock B on Mac, iPhone 18 Pro and Pro Max in Light and Dark (node render, 3 Dec).

## Rejected
- A, the three off with the blue ticks kept. C, no outline numbers at all. Keeping today's card.

## Replaced (commits behind the old look)
- Accent hairline, 01 02 accent numerals, tinted objectives box with accent ticks: as of 1b17580b7 (`styles/app-04-presenter.css` `.pz-dtitle::after`, `styles/app-05-presenter-cards.css` `.pzo-obj`, `.pz-outline ol li::before`, `.pz-outline ul li::before`).

Pinned by `tests/title-card-quiet.test.ts` (every stylesheet under `src/`).

## No "Outline" head under "Outline and objectives" (4 Dec 2026)
His standing rule that day ("no redundant headers and wasted space", "ALL CARDS get this"; bug hunt W8b): the whole card's heading already says "Outline and objectives", so the "Outline" head over the numbered list is gone; "By the end you can" stays over the objectives. Cut in two (a phone on its side), the first part's heading is still "Outline". Code: `TitleCard.tsx`. Test: `tests/no-card-pages.test.ts`.
