# scope-dark-screen

Logged: 22 Dec 2026 9:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he asked for the endoscopy screen to look closer to a real machine's display, and picked mock C: "C for endoscopy; don't change doppler".
**Fix:** a slide's scope card is a dark screen (`--scope-bg`, as the Tests card's) with the round view on it, its words and pressures in the screen's inks. The picture reaches 8 px into the word rows, so the card's height is unchanged. Tests card, lens and Doppler unchanged (`docs/approved/scope-card.md`).
**To test:** the Endoscopy talk, slide 2 and the insufflation slide (8), on a phone and a Mac. `node --test tests/endo-own-look.test.ts`.
