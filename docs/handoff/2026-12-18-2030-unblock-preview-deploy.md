# unblock-preview-deploy

Logged: 18 Dec 2026 8:30 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** since main was fast-forwarded (005753ac) every Pages run failed in "Build the live site (main)": main's release gate refuses a record with 13 failing tests (nightly 4ef0caed), and that step ended the whole job, so the preview (ge1swr) was not published either.
**Fix:** root cause = one job builds both copies and a refused main build killed it. The main build now runs inside an `if` in pages.yml: refused or failed, it warns on the run and in its summary, `/` falls back to the redirect to `/preview/` plus the tester guides (`/guides/`), and the preview deploys. The gate itself (scripts/release-gate.mjs, build.mjs) is untouched: main still ships nothing without a green record.
Tests fixed with it: budgets-not-inline (three ceilings moved into tests/budgets.json, numbers unchanged), curve-points (gastric-varices words say 9.2 mm, the chart's 9.24), notes-no-repeats (ncph slides 4, 10, 19, 21 and hyperdynamic 10 backgrounds reworded, two stale allowed pairs dropped), L6 (gastric-varices left LAST_FILL_NOW at 50%). Already green when re-run: b12-presenter, controls-effect-f, notes-chart-names, rw-talk-words, background-step-cap.
**Still red (so main stays on the fallback):** the hard blank gate on printed notes (13 talks over their ceiling, tests/notes-blank-gate-red.test.ts, plus ncph 5 pages over after the NRH slides), first-open-spikes and frame-cost-walk (timing, being run alone). No ceiling raised.
**To test:** `node --test tests/pages-workflow.test.ts`; after the deploy, `/preview/build-info.txt` names this commit.
