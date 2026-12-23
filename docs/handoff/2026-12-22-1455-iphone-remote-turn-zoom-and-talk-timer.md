# iphone remote turn zoom and talk timer

Logged: 22 Dec 2026 2:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked for the whole list of phone controls ("Do all"); this is the first two of them.
**Fix:** a drag on the phone's picture turns the figure and a pinch zooms it, in a talk too (controller.ts farHand); Reset view, Next or Back puts it back. The clock takes a timer and the phone flashes when it comes (an iPhone web page cannot vibrate).
**To test:** drag and pinch the picture on a slide with the figure showing; set the timer from the clock. `node --test tests/remote-lecture.test.ts`.
