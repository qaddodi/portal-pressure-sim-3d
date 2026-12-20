# push-gate-bakes-the-menus-patients

Logged: 20 Dec 2026 12:06 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server Gate went red on `a15853a6` with `baked-patients.test.ts`, which the local gate had passed. `public/patients/baked.json` is
gitignored and made at build time, and `scripts/pre-push.mjs` lays in only `bake-skins`, `bake-welds` and `bake-organs`. The test reads that file at
import, so the moment a change selected it (an engine pin move selects it) it threw: red on the Gate runner and in any fresh container, green only
where somebody had happened to run a build.

**Fix:** `bake-patients` joins the three bakes the gate lays in. It skips itself on its own signature like the others, so it costs 0 s unless what it
is made from changed (74 s here, with the pin just moved). Proved by deleting `public/patients/baked.json` and running the gate: it baked it and the
test ran. Gate green, 0 failed.

**To test:** `rm -f public/patients/baked.json public/patients/baked.json.sig && npm run pre-push` — the run prints `ok bake-patients` and
`baked-patients.test.ts` passes.

**What could still be wrong:** the preview build's own lint reports `checks lint failed` on the deploy runner, and has since this morning's push:
the ratchets compare each file with its version at the fork point and the deploy's checkout has no `origin/claude/project-thread-ge1swr` or
`origin/main` to read, so the lint fails closed (it only bites when a push touches a ratchet-watched file, which is why it had not shown before).
Nothing on the page is affected and the preview ships, but on `main` a failed lint fails the build, so a release would stop there. It needs its own
thread: either the deploy fetches the base branch, or the build sets `PPS_SKIP_GIT=1` deliberately, since the ratchets are a branch-diff check a
deploy cannot run and the push gate and the server Gate both enforce them already.
