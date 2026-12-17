# Labels: the atrium name on the heart re-framed every figure naming it

Logged: 16 Dec 2026 11:44 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** tests/labels-everywhere.test.ts failed 2 of 9: 71 asked names on a vessel against the frozen 57, and 50 leaders against a floor of 55. Since 9019a51d3 the right atrium's name stands on the heart, and the slide frame, which holds each named station's dot, moved with it: every figure naming the atrium shifted about 24 px, and the hepatic and portal names (RHV, CONF) lost their clear spots on the phone (14 more on a vessel).
**Fix:** root cause: one point served as both the name's anchor and the frame's keep point. A point station now carries `frameAt`, the node it always kept (stations.ts), and cams.ts `stationDot` reads it, so the name stays on the atrium and no picture re-frames. No solver or budget change. Pinned in tests/station-on-structure.test.ts.
Also: WIDE_ROUTES loses choose-treatment/a5#1 and tips-candidacy/heart-2, declared in 1183ea815 only because of this shift (their veins read 7.9 and 7.3 px); with the frame back they are wide enough again, and the test fails if a declared route no longer needs it.
**To test:** `node --test tests/labels-everywhere.test.ts tests/station-on-structure.test.ts tests/camera-framing-rules.test.ts` (9, 3 and 12 pass). On a phone, Circulation slide 2: the atrium name on the heart, Right hepatic vein clear of the veins.
