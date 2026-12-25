# Frame cost walk: judged at the machine's measured speed

Logged: 22 Dec 2026 6:37 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the last set-aside test, the frame cost walk (`tests/frame-cost-walk.test.ts`), still failed on a cloud container after the Sinusoid's frame was made cheaper:
the Doppler probes (6.8 to 10.1 ms of 7.0) and opening the Circuit (5.0 to 7.9 of 6.0) sat at their ceilings, with the code where the walk last passed and today's alike.
**Fix:** root cause: the ceilings are wall-clock ms measured where the app's calibration kernel ran in 0.88 ms (`src/clock/calibrate.ts`); the same container read 1.95 ms early on
22 Dec and 1.2 to 1.4 later. The walk corrected for a crowded CPU (load) but not for a slow one. His ruling, 22 Dec ("Agree", `docs/decisions.md`): each walk now records its
machine's speed (the fastest kernel run of every load sample) and the test holds every ceiling at the walk's median speed over 0.88, never under 1 (`speedFactor`, `tests/walk-load.ts`).
`tests/budgets.json` is unchanged; a failure's message names the load and the speed. Only the frame cost walk uses it; `tests/background-step-cap.test.ts` is judged as before.
On this container at speed 1.39 to 1.40 the test passed 3 of 3 four times running, one walk each: Sinusoid patient change 16.9 to 22.2 ms (also under its unscaled 28.8 and 27.6),
probes 5.8, 7.5, 9.0 ms (ceiling 9.8 at that speed), Circuit open 5.2 to 7.3 (8.4), procedures 8.5 to 14.4 (22.8). Its entry is out of `tests/quarantine.json`, which is now empty.
What could still be wrong: the kernel is float work over typed arrays; a machine that is slow in another way (memory, a starved collector) is not seen by it.
**To test:** `FRAME_WALK_LOG=1 node --test --test-force-exit tests/frame-cost-walk.test.ts` (about 5 minutes, alone on the machine); it prints the load, the speed and each part's worst frame.
