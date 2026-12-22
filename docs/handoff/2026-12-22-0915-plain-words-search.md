# plain-words-search

Logged: 22 Dec 2026 9:15 AM Eastern. Status: pushed, not yet seen

**Problem:** Search found a slide only when every typed word was in its title, so a question in plain words found nothing (220 trainee questions, held-out half: 0.9% in the three rows shown).
**Fix:** slides are ranked by all their words with a plain-word table and hidden phrases (docs/approved/search.md, `rank.ts`); index made at build time, no model. Held-out half: 81% in three, 89% in eight.
Commands unchanged. Left out: a browser language model (+6 points for 25 to 35 MB; his choice). Seen, not changed: a phone's talk cut can number a slide differently from Search's "slide n".
**To test:** open Search, type "why does TIPS cause confusion" or "blood thinners for liver vein clot". `node --test tests/search-finder.test.ts`.
