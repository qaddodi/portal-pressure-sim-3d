# ten years slide no longer stays blank

Logged: 22 Dec 2026 9:43 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a Mac at 1440 x 900, Next onto "A year without bleeding: has he recompensated?" (Ten years) showed no cards, ever. The first walk on the free machines found it (`slide-unseen`).
**Fix:** the enlarge button wraps the card's title, which made the card too tall to enlarge, which took the button away, and so on: the card was measured for ever.
A button taken back once now stays off for that card (`offerZoom`, card-zoom.ts), for every card. The walk also waits up to 20 s for a card.
**To test:** `node --test tests/deck-card-zoom.test.ts`; on a Mac window of 1440 x 900, Ten years, slide 21, then Next.
