# The stent's own label

The TIPS or DIPS stent's label reads "TIPS 10 mm", then its waist ("6.3 mm × 3.0 cm") and its end stenosis ("distal stenosis 3.5 mm") where it has them, a line each (Mohammad, 17 Nov: "show the diameter and the waist and length").

## Which line stays when it must shorten (4 Dec 2026)

**Ruling (his pick "Keep the stenosis line", capture 94f3447 item 8, TIPS Doppler 8):** where the whole label has no place, a stent with an end stenosis shows the stenosis line alone; "TIPS 10 mm" (and the waist) go. A stent with no stenosis shortens to its own line, as before.

- Rejected: "Keep the stent size" (the old rule: the stenosis was dropped first, so the iPhone never showed the stenosis the slide warns of).
- Code: src/scene/labels/stent-labels.ts `geoSets`. Tests: tests/labels-stent.test.ts, tests/stent-stenosis-kept.test.ts (iPhone 18 Pro, Pro Max, Mac).
