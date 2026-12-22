# moving frames count no chosen pauses

Logged: 22 Dec 2026 11:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone ?perf at 450fdad6 read 20.4 moving frames a second with 6 ms of work. The "moving" median counted any gap between two such frames,
also one the clock had chosen (an ambient tick let go, then a full ask arrived), and filed it as a wait on the chip.
**Fix:** the clock marks a frame that came after a let-go tick. ?perf's moving rate leaves its gap out and says how many there were; the upload pacing is told the pause was chosen. The line also splits the gaps by what the frame before drew: the figure, or cards only.
This is a real counting fault but may not explain his figure: in the report only 401 ticks were let go in 991 frames, so some of the 49 ms gaps are probably real.
**To test:** `node --test tests/perf-meter.test.ts`. On the next iPhone report read the moving line: what it still shows below 60 fps is real slowness.
