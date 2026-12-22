# merge lane retired app name in a comment

Logged: 22 Dec 2026 9:37 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a comment brought in with the faster iPhone load named the retired app, which `tests/no-sibling-checkout.test.ts` forbids. The batch gate had left that test past its time budget.
**Fix:** the comment is reworded. Merge batches now run the gate with `--budget 900`, so tree-wide tests are not dropped.
**To test:** `node --test tests/no-sibling-checkout.test.ts`
