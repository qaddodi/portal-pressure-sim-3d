# signoff-words-about-date

Logged: 20 Dec 2026 5:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit F-8) every sign-off record was made by Claude reading the source text, yet 216 said "verified" and the table's own `check` was a second hand-typed state that could disagree. (F-10) About said "Updated November 2026", typed by hand.
**Fix:** the status word is now `llm-source-check`, and `checkOf(key)` (scripts/clinical-guard.mjs) derives each fact's check from signoff.json; the typed `check` is gone from facts.ts and figures.ts. No clinical claim changed, nothing is marked as a person's review. About's date is the build's commit date (build.mjs stamps VITE_BUILT; boot/release.ts `aboutLine`).
**To test:** `node --test tests/clinical-facts.test.ts tests/release.test.ts`; open About: it reads "Updated <build date> · Version ... · build ...".
