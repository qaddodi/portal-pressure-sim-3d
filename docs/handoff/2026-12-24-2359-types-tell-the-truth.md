# The typecheck now reads what it claims to (25 Dec review, F2, F3, F4, F15)

**Problem.** `npm run typecheck` said 0 errors while the engine's clinical cut-offs and the patient's parameters were `any`
(50 `@ts-ignore`, `Params = any`), and every error in `scripts/` was thrown away. A renamed cut table could print "≥undefined mmHg".

**Fix.** The suppressions are gone (lint refuses new ones), `Params` is typed and held to the engine's defaults, scripts are judged,
119 more `.js` files carry `// @ts-check`. A clean run prints what it still does not judge. No behaviour or look changes.

**To test.** Nothing to see in the app. `npm run typecheck`. Pushed, not yet seen.
