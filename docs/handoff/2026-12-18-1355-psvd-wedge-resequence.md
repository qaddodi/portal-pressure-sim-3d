# psvd-wedge-resequence

Logged: 18 Dec 2026 1:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NCPH talk could not show why a low HVPG can be wrong, or how a vein-to-vein communication is handled at the catheter.
**Fix:** five slides after the EUS ladder (valid wedge, direct gradient, communication with contrast escaping and HVPG hidden, re-wedge past the branch, valid HVPG again). A bridge tube joins the right hepatic vein to the middle one and fades into it. The catheter never changes any pressure. The leak and re-wedge need the PSVD engine pin (engine thread); until it lands the leak slide still reads as valid.
**To test:** NCPH talk, slides 6 to 10; `node --test tests/deck-cath-clock.test.ts`.
