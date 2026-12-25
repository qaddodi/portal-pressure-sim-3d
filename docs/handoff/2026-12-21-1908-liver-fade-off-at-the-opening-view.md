# liver fade off at the opening view

Logged: 21 Dec 2026 7:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone ?perf showed the figure slow. At the opening view the GE junction fade (focus reveal) was already on, 5% to 24% by screen, because the home framing is 1.18 to 1.24 of the whole figure and the fade began at 1.15: the liver's tip faded with nothing zoomed, and the liver and stomach were drawn extra times.
**Fix:** the fade begins at 1.3 and is whole at 1.5 (was 1.15 to 1.45); slides about the varices keep it by their own word. Its stencil silhouette is drawn in one pass, not two. Frame rate on the phone not measured.
**To test:** `node --test tests/focus-reveal.test.ts`; on the phone the liver's tip is whole at the opening view and still fades on the varices slides.
