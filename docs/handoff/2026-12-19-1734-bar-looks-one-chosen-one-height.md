# bar-looks-one-chosen-one-height

Logged: 19 Dec 2026 5:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** review R3/R4 follow-up, the six look changes he approved on the mocks ("Yes, all recommended"): the chosen icon toggle was an accent box in two places (H-7), bar buttons were 32 to 46 px by place (H-3, H-4), focus rings sat at 1, 2 or 3 px (H-16, H-20), a disabled text button used a grey instead of the shared dim (H-8), the treatment Count was a badge (G-4) and Compare had its own switch (G-13).
**Fix:** one raised chosen look in `surface/button.css`; bar buttons take `--hit` (the top bar's `--bar-h`, bounded by its pill so the figure's room is unchanged: phone pill 42 px keeps 36, laptop and iPad 40); focus offsets are 2 px (or -2 px inside); `.ui-b-text:disabled` falls to the dim; `.tcp-n` is accent words; Compare uses `<Seg>` and its `.cmp-seg` sheet is gone. Pinned by three new cases in `tests/one-close-tap.test.ts` (no px height on a bar button, one chosen look, ring offsets). The tap-size baseline fell.
**Not verified:** a rendered check on a device or in the headless layout run (it timed out building); hover and focus states; a taller phone top bar (waits for his ruling, it moves the figure's room).
**To test:** `node --test tests/one-close-tap.test.ts tests/tap-size.test.ts tests/sheet-swipe.test.ts`. On a device: a pressed toggle in the bar shows raised (grey lift), not blue; the Compare switch is the segmented control; Tab through the top bar and see the ring clear of the button; the treatment sheet's change count is blue words.
