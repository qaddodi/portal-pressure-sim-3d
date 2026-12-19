# motion-approved-timings-topbar-fade

Logged: 19 Dec 2026 5:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 19 Dec review (R1, I-8): each surface picked its own motion. Sheets rose at 380 to 400 ms and left on the same curve, card zoom had its own 480/280, labels faded at 180 to 260 ms, the Ease default was a third curve, hand glides each carried speed their own way, and a top bar fit step dropped the words at once while the buttons jumped.
**Fix:** the timings he approved in motion mock A, all read from `src/shared/motion.ts` and the CSS tokens: sheets 420 in on the arrive curve, 240 out ease-in (`--sheet-in/--sheet-out/--sheet-out-ease`, every sheet: menu, context menu, dialog, shell, treat, tests thumb); card zoom 520/340; dock 240/420 (keeps its arrive curve, it follows a finger); labels 240 (room 120); tag back 240; Ease default `easeMove`; the profile fade `easeMove`; fades in the lobule, micro lobule and circuit tubes on smoothstep; the wheel, page push and gesture glides carry speed through the one `easeCarry`. Feedback waits D_SMALL + slack for Settings to leave. Top bar fit step: words fade over 240 ms, then the buttons close up (`topbar-motion.copied.js`, `lead`).
**To test:** open and close Settings, the three-dot menu and a card on iPhone: in a touch slower, out quicker. On iPad narrow the window until the bar drops its words: they fade, then the buttons close up. `node --test tests/card-motion-2d.test.ts tests/menu-parity.test.ts tests/deck-card-zoom.test.ts`.
