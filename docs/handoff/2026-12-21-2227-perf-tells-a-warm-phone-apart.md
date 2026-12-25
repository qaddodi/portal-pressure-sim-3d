# perf tells a warm phone apart

Logged: 21 Dec 2026 10:27 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone read 58.8 fps and three minutes later 13.9 ("hot"), and ?perf could not tell a warm phone from a heavier view.
**Fix:** ?perf now gives the chip's median frame time by view (its first minute against its latest), frames a second and the chip's busy share over the last minute, and runs the calibration again each minute (clock/gpu-meter.ts, clock/calibrate.ts).
**To test:** `node --test tests/perf-meter.test.ts`; on a device, the next ?perf report carries the new lines.
