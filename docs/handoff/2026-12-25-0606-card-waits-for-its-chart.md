# card waits for its chart

Logged: 25 Dec 2026 6:06 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** going back a slide in the Ten years and Variceal bleed talks, the data card was measured before its chart had drawn: it was replaced twice, then stood with the chart cut (the layout walk: about 30 findings a size).
**Fix:** a card let in before its chart draws now waits for the picture on every measure, not only the first (`waitsForCharts(…, waiting)`, cards/box-lock.ts). The walk of both talks finds nothing on iPhone, iPad and Mac.
**To test:** Ten years, go to slide 13, then Back: the chart card stands whole and does not blink. `node --test tests/card-lock-waits-for-charts.test.ts`
