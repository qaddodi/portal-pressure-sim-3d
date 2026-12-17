# Tests: engine chains read from the baked file, deterministic engine runs kept on disk

Logged: 17 Dec 2026 12:50 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 136 test files over 30 s hold 61% of the suite's 245 CPU-minutes. About 40 of them re-ran every talk's engine chain from scratch (8 min CPU for 43 talks) in every process, though the baked chart files already hold those exact results; `histories` replayed every course and three files pressed every deck's compare buttons, again in every process.
**Fix:** `tests/chain-results.ts` reads a chain from its baked file by chain signature (digit-for-digit equal to a live run, checked on four decks; words changed since the bake run live as before). `tests/disk-memo.ts` keeps a deterministic run on disk, keyed on the import graph plus a salt, kept only if it reads back deep-strict-equal; `histories` and `tests/button-states-memo.ts` use it. Nothing weakened: each test asserts what it did. Alone, CPU s before to after: lapse-starts 428 to 3.5, doppler-pin 176 to 17, words-match-model 128 to 20, variant-state 343 to 82, site-readings-agree 136 to 0.6, same-change-same-state 160 to 7, histories 178 to 16 (warm), prose-tokens 87 to 7. First run on a cold cache costs what it did.
**To test:** `node --test tests/lapse-starts-everywhere.test.ts tests/histories.test.ts`; `PPS_NO_MEMO=1` runs the memoed ones live. `tests/curve-points.test.ts` and `charts-baked` gate 4 were already red before this.
