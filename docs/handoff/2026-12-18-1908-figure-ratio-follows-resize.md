# Figure pixel ratio follows the window (Mac ?perf: 5120x2880 canvas in a 2560x1440 window)

Logged: 18 Dec 2026 7:08 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his Mac ?perf (005753ac) drew the figure at 5120x2880 (2x) in a 2560x1440 window, 14.7 MP with 4x MSAA, chip median 36 ms. The pixel budget (8.3 MP, quality.ts) gives 1x there. R3F sets the Canvas `dpr` prop again on every size change, and Stage handed it the ratio worked out at mount, so any resize put the old 2x back over the Figure detail effect's 1x.
**Fix:** the Canvas takes the live ratio (`figure-dpr.ts`, set by the effect), so a resize, a governor notch or a gesture drop is never undone. A move to a screen of another ratio re-works it too.
**To test:** open at a small window, drag it to 2560x1440: ?perf "figure:" reads 1.00x. `node --test tests/figure-detail.test.ts`. Not seen on a device; a 5K window now draws at 1x, softer than 2x.
