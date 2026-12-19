# treat-ruled-rows

Logged: 19 Dec 2026 6:23 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Treat's 15 procedures and 3 fluids were bordered tiles with icons, the only tiles in the card, while Drugs is ruled rows (review H-1).
**Fix:** `.order-btn` is now a ruled row at its source (no box, corner or fill; a hairline under each; icon dropped; the in-place tick draws at the row's end). Sheet: `docs/approved/treat-rows.md`; a test holds `.order-btn` flat. The oxygen ramp is untouched.
**To test:** Treat, Procedures and Fluids tabs, any screen: names on hairline-ruled rows like Drugs. Place a procedure: the row tints and a tick draws at its right end. Press a fluid: the row tints and eases back.
