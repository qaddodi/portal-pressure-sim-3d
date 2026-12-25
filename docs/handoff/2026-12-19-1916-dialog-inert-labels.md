# Opening a dialog no longer restyles the figure's labels

Logged: 19 Dec 2026 7:16 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a dialog (Search, Guide, About) makes everything beside it inert (`surface/backdrop.ts`), including the six `aria-hidden` label layers. `inert` is inherited, so each flip restyled all of their labels: about 1,400 elements on every open and every close (a Mac, headless).
**Fix:** the backdrop leaves out a part that is `aria-hidden` and holds nothing focusable: it is already out of the accessibility tree, takes no pointer (`pointer-events: none`) and has nothing to focus. A second open is 1,496 to 440 elements restyled, a close 1,547 to 431. The first open still restyles 1,956 once (the sheets' code and styles come in then).
**To test:** `node --test tests/dialog-backdrop.test.ts`. Open Search with `/`: the page behind still cannot be reached by Tab or a screen reader swipe, and the figure's names are unchanged.
