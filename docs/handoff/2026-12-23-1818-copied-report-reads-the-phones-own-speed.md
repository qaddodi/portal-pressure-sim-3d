# copied report reads the phones own speed

Logged: 23 Dec 2026 6:18 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his tenth iPhone ?perf (1fdc3e7a) went from 18 to 60-70 ms a figure frame when he set cirrhosis to 100%. On a local copy a redraw costs about the same before and after
(the change makes the liver and vessels reshape, so the figure redraws nonstop for about 25 s). The report had no reading of the phone's own speed: the background one had not run.
**Fix:** Copy (the ?perf box and Diagnostics) times the fixed kernel at that moment, about 30 ms, so a phone that slowed its processor reads apart from a slow draw. The figure is unchanged.
**To test:** `node --test tests/perf-meter.test.ts`. In a copied report read the "calibration" line: 0.28 ms was his phone's cool reading.
