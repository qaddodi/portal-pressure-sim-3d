# day button in the play bar gets its own class

Logged: 1 Jan 2027 10:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the upright phone's day button carried `tl-time`, the class of the plain clock, so `tap-size` read it as a control under its floor.
**Fix:** the button is `.tl-when` with the clock's words in a `.tl-time` span inside. It looks the same and is 44 px tall.
**To test:** `node --test tests/tap-size.test.ts`.
