# preview build carries no address

Logged: 20 Dec 2026 5:51 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the preview stood on ddd2ddab (1:17 AM) while ten pushes landed. From 5:23 AM (6a0bb38, the address check in the build) every preview build failed: the Pages workflow passes the FEEDBACK_EMAIL secret as VITE_FEEDBACK_EMAIL, and the bundler copies the whole env object into every file that reads `import.meta.env` as an object (`(import.meta as …).env?.X`, 14 places), so the address was in 9 files and the check stopped the build. Before that, the bake hold plus the deploy's cancel-in-progress kept any build from running (reported in the thread; a separate fix).
**Fix:** scripts/build.mjs hands vite `bundleEnv(process.env)` (scripts/dist-addresses.mjs): every VITE_ variable the page does not read (APP_VARS) is dropped before bundling, so no secret in the build environment can ship, whatever the workflow passes. Workflow untouched. A test case in tests/release.test.ts pins the filter and that every VITE_ name the source reads is in APP_VARS.
**To test:** `node --test tests/release.test.ts`; after the deploy, /preview/build-info.txt names this push or a later one, and Settings shows no Send feedback row (as intended since 6a0bb38).
