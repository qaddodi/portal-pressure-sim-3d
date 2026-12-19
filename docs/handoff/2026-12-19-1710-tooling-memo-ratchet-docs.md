# tooling-memo-ratchet-docs

Logged: 19 Dec 2026 5:10 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (19 Dec review, L-tooling) controls-effect shards ran 115 to 209 s each and shader-bindings 261 s (240 s in check (a) alone), so the gate's 150 s limit timed them out and shader-bindings sat in quarantine; the source-grep ratchet counted only `assert.match`, not the `includes`/`match`/`test` form; AGENTS.md named one workflow and "no record file", HANDOFF.md section 3 was six days old.
**Fix:** root cause is deterministic work redone on every run. controls-effect-check.ts keeps each deck's verdict on disk (tests/disk-memo.ts, keyed on the files imported and the deck's words; 115 s cold to 1 s warm for share d). shader-bindings (a) keeps the parse verdict the same way glsl-compile already does (261 s cold to 48 s warm); its quarantine entry is removed. The ratchet now counts boolean greps on raw source too (fork-point rule, one new test case). AGENTS.md and HANDOFF.md name bake.yml and the tests-status.json snapshot honestly. The shared bake cache already holds only the current engine key (43 charts, 43 notes); `bake-charts --check` says current after restore.
**To test:** `node --test tests/source-grep-ratchet.test.ts tests/controls-effect-d.test.ts tests/shader-bindings.test.ts` (set PPS_NO_MEMO=1 to run live).
