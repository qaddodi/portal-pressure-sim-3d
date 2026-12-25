# trial-card-ink-contrast

Logged: 21 Dec 2026 11:25 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the treated arm's percentage in the folded trial question card used the chart series blue (`--s1`), under 4.5:1 as text on the card in four looks, so `contrast-pairs.test.ts` went red and was quarantined.
**Fix:** the text uses the accent ink, as the paper card's lead number does; the bar keeps the series colour (not text). Quarantine entry removed.
**To test:** `node --test tests/contrast-pairs.test.ts`.
