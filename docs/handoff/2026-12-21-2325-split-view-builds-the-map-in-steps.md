# split view builds the map in steps

Logged: 21 Dec 2026 11:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `tests/background-step-cap.test.ts` was red since 6c6a4971: the split view's step "twin circuit" took 62 to 87 ms against 54.
**Why:** the Circuit's 24 liver branches were all built in one step, and the smooth joins gave each up to four times the slices.
**Fix:** `CircuitTubes.buildSteps` lays them three a step (worst 9 ms in node). The drawing is unchanged.
**To test:** open a slide that compares two patients: no hitch as the second figure is made. `node --test tests/background-step-cap.test.ts`.
