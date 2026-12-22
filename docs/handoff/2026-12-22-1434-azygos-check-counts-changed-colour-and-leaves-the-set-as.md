# Azygos check counts changed colour and leaves the set aside list

Logged: 22 Dec 2026 2:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the azygos weld check counted every pixel whose outline distance moved by over a pixel, deep in the lumen too, where no colour changes. It read 5.2 and 4.8% against 4% while renders showed no difference.
**Fix:** tests only. It counts pixels the depth rule changes between lumen, line and dropped (2.7% iPhone, 1.9% laptop). The 4% limit is unchanged, and `tests/skin-gate.test.ts` leaves `tests/quarantine.json`. A new case shows the count still fails on a broken weld (the ramp until 22 Nov: 7.2 and 6.2%).
**Not covered by this count:** the notch at the varices' drain is the drain's tube being cut, not the depth rule.
**To test:** `node --test --test-force-exit tests/skin-gate.test.ts`
