# warm up draws wait for the chip

Logged: 21 Dec 2026 7:36 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his second iPhone ?perf: the page was held 186 to 343 ms, and frames took 68 to 148 ms, mostly 35 to 47 s after opening, while the background warm-up drew the graphics pipelines. A warm step is 1 ms on the page but its pipeline build lands on the chip later; steps came every 12 ms or so without waiting for it. That the builds queued up is inferred, not measured on a phone.
**Fix:** the pipeline and organ-map warmers send the next draw only when the fence of the last has signalled (`oneOnTheChip`, materials/warm.ts). ?perf's hold lines now name the draw: `slot:warm-pipelines, ShaderMaterial vessel toon, ...`. One slow build can still hold the page by itself; its name will show which.
**To test:** `node --test tests/pipeline-warm.test.ts tests/quiet-slot.test.ts`; on the phone wait a minute after opening, then ?perf Copy: the hold lines name their draw.
