# slide list twice named

Logged: 25 Dec 2026 8:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a phone the slide list showed two rows with one name in the Day, Stiffness and TIPS Doppler talks: part 3 of a cut slide repeats part 1's title, and only a row right after its twin was marked.
**Fix:** a part of a cut slide whose title the list already has says "(continued)", in the list and the phone remote; checked over every screen cut. No slide title changed.
**To test:** open Day on an iPhone, press the slide number, read slides 5 to 7. `node --test tests/deck-presenter-jump.test.ts`.
