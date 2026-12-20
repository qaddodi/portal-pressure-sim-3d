# private-email-out-of-build

Logged: 20 Dec 2026 5:01 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the audit (C1) found the owner's own Gmail address as a string in 10 JavaScript chunks of the public preview. `pages.yml` passed the secret `FEEDBACK_EMAIL` as `VITE_FEEDBACK_EMAIL`; Vite inlines every `VITE_*` value into the bundle, and a static site has no server side, so a GitHub secret only hid it from the run's log. HANDOFF 1.10 wrongly said it was private.
**Fix:** root cause: the feedback mailto link made the app carry an address, and a static site publishes every string it holds. (1) The owner chose copy-report only, and asked that GitHub Actions be left alone: `feedbackEmail()` now returns nothing, so no address is ever read from the build, whatever the workflow still passes (the Send feedback row, the crash note's send button and the About mail paragraph are absent). (2) `scripts/dist-addresses.mjs`, run by `build.mjs` after the bundle, fails the build on any email address in `dist/` (RFC 2606 names aside; the log shows `***@domain`); checked on the 394 live preview files, it flags the 10 chunks and passes the rest. (3) HANDOFF 1.10 and docs/release.md say what is true. Test: `tests/release.test.ts`.
**Note:** an earlier push (8fde932) also swapped the workflow's secret for a variable; that is put back in this push. The old `FEEDBACK_EMAIL` secret is now unread: delete it when convenient.
**Still open:** a copy-report Settings row, and the tester guides, tutorial and About words that still describe the mail draft.
**To test:** `node --test tests/release.test.ts`; after the deploy, fetch the preview's chunks: no `@gmail.com` anywhere.
