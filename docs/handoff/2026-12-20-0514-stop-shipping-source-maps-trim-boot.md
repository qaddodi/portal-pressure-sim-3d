# Stop shipping source maps and trim the boot payload

Logged: 20 Dec 2026 5:14 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit H3) 393 hidden source maps (83 MB) were published beside the chunks; `<chunk>.js.map` answered 200 and gave away the original TypeScript. A first visit also pulled 4,256 kB before the app was usable (budget 4,400, target 4,000).
**Fix:** `scripts/no-maps.mjs`: the build moves every map to `dist-maps/` last and fails on a map or a script naming one (workflow files untouched, his word; main ships maps until it gets this build script, a later merge); Boot: the skin worker (made only at a skin rebuild) joins the late list (-143 kB); the build strips the `//` notes of shader template strings, `scripts/glsl-comments.mjs` (about -63 kB, line numbers kept); the baked geometry is gzipped by Zopfli, `scripts/gz-best.mjs` (-69 kB boot, -66 kB late). Budget 4,050, geometry 2,165. To read a stack trace, rebuild that commit: its maps are in `dist-maps/`.
**To test:** `node --test tests/no-source-maps.test.ts tests/glsl-comments.test.ts tests/gz-best.test.ts tests/pages-workflow.test.ts tests/pwa.test.ts`; after the deploy `curl -I <preview>/assets/<any chunk>.js.map` must not be 200 and `/preview/build-info.txt` names the new boot figure.
