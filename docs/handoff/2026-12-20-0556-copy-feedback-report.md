# copy-feedback-report

Logged: 20 Dec 2026 5:56 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the address left the build (his "Copy report only" pick) Settings had no feedback row, the crash note no report button, and both tester guides, the tutorial and About still said the app drafts an email.
**Fix:** root cause: feedback was built around a mail link. Now Settings > Copy feedback report and the crash note's Copy report put title, details, view link, errors and the whole self-check packet on the clipboard (`copy-report.ts`; the copy starts inside the tap with a pending clipboard item, a refusal leaves a one-tap Copy report button). Mail code, address reads and link caps are gone. Both guides (words, captions, heading, the two Settings pictures), the tutorial and About say copy and "the app sends nothing". The address check stays.
**To test:** `node --test tests/feedback-short.test.ts tests/copy-text.test.ts tests/guides.test.ts tests/tutorial.test.ts tests/pages.test.ts`; on a phone tap Settings > Copy feedback report, paste into Notes. Clipboard on iOS Safari not yet seen.
