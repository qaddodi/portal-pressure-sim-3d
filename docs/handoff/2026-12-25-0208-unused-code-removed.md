# Unused code bindings removed (25 Dec review, F16)

**Problem.** About 105 unused imports, variables and dead private functions sat in `src/`, and one test counted rebuilds through a
method nothing called, so two of its checks could never fail.

**Fix.** 104 removed (the last was that method: the test now counts the real builder and proves the counter counts, then the method went).
Every call with an effect stays. The compiler option stays off so no other work is blocked.

**To test.** Nothing to see in the app. `node --test tests/micro-lazy.test.ts`. Pushed, not yet seen.
