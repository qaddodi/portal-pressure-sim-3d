# iphone remote reads a graph with a finger

Logged: 22 Dec 2026 4:23 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Do all" to the list of phone remote ideas, one of which: tap a chart to fill the screen, then slide your finger along it to read values.
**Fix:** with a line graph's card enlarged, the held finger shows a hairline on the big screen with each line's value at that day or second. The two line-graph drawings give their values with their frame; nothing changes without a phone.
**To test:** MASLD talk, "Without CSPH, what does a falling LSM mean?" or the slide on 12% weight loss: tap the graph on the iPhone, then hold and slide across it. `node --test --test-force-exit tests/remote-lecture.test.ts`
