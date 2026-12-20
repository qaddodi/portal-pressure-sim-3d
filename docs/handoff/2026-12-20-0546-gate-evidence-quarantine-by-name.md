# gate evidence quarantine by name

Logged: 20 Dec 2026 5:46 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit M6) two tests were red at the release (device-presence, dive-blur-anatomy) while a quarantine named whole files, so any new failure in them was hidden, and a green deploy showed no test had run on its files ("checks ok" meant typecheck, lint, bakes).
**Fix:** the bridge vein's two raw `.visible =` writes are gone (pushFades is the one writer of a fan's visibility); the blur test now runs the scene (the field frame reads as landed) instead of grepping `lobuleRest()`. Quarantine entries name their red tests (and failure text); any other failure in the file fails the gate. Every gate run writes `release-manifest.json` (git-ignored; a release commit adds it): main blocks a stale, dirty or failed one and says "tests: not verified" when there is none; build-info names each check.
**To test:** `node --test tests/pre-push-gate.test.ts tests/release-gate.test.ts tests/device-presence.test.ts tests/dive-blur-anatomy.test.ts tests/embolized-vessel.test.ts`.
