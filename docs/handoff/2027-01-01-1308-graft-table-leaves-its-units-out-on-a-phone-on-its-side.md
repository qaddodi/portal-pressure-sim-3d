# graft table leaves its units out on a phone on its side

Logged: 1 Jan 2027 1:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the redesigned Graft tab hid its units, divider and 'Too much flow' with `display: none` on a phone on its side, which `no-pop` refuses.
**Fix:** those are left out of the markup in that layout, as the 'Nothing done' label already is. Looks the same.
**To test:** `node --test tests/no-pop.test.ts tests/graft.test.ts`.
