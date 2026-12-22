# Handoff documents match today's app

Logged: 22 Dec 2026 9:06 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** HANDOFF.md described 19 Dec (42 talks, no server checks, the merged-on-request rules of before 21 Dec) and the topic guides named files and flags that are gone.
**Fix:** HANDOFF.md sections 1 to 5 rewritten against the code and his rulings to 22 Dec; AGENTS.md, README.md and 17 topic guides corrected. Documents only. docs/decisions.md and docs/approved/ are unchanged.
**To test:** `node --test tests/docs-exist.test.ts tests/guides.test.ts tests/clinical-facts.test.ts tests/deck-author-guide.test.ts`.
