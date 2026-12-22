# Make weak tests prove something

Logged: 22 Dec 2026 11:03 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "find tests that pass without proving anything, and make them real" (his yes, 22 Dec). Some tests passed with no assertion ever running. Seven files also declared tests before a top-level `await`, and the forced exit (`--test-force-exit`) dropped the later tests unrun and unreported.

**Fix:** tests only, no app source changed. Seventeen repairs, each but two (pure removals) seen to fail with its subject broken on purpose. The late awaits moved above the first test, and `tests/test-runners-exit.test.ts` now fails if one comes back. Two dead checks removed (a tautology in deck-tools; a "no chevrons" rule that a later ruling replaced, in micro3d-sinusoid).

**Found, not fixed here:** the azygos weld into the superior vena cava moves its outline 7.8 to 8.0% against the 4% limit. The test is in `tests/quarantine.json` (to 4 Jan); the limit is unchanged. This thread looks at it next.

**To test:** `node --test --test-force-exit tests/test-runners-exit.test.ts tests/skin-gate.test.ts`
