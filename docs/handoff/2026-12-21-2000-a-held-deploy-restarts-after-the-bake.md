# a held deploy restarts after the bake

Logged: 21 Dec 2026 8:00 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the preview stayed one push behind (20145bb3 while the branch tip was f34ae760). f34ae760's deploy was held for unbaked charts; an earlier commit's bake then made them all, so f34ae760's own bake added nothing and skipped "Start a deploy".
**Fix:** `.github/workflows/bake.yml` also starts the deploy (and the gate again) when every deck is current and this commit's own push deploy was skipped. The stuck preview was restarted by hand with a `pages.yml` dispatch.
**To test:** `node --test tests/bake-workflow.test.ts`. The new branch has not yet been seen to fire on a real held push.
