# Model against published studies: parked, not merged

**Problem.** A page showing where the model matches published studies and where it does not was started. Mohammad asked on 22 Dec to hold it: "don't make it yet". Do not build or merge it until he says so.

**Fix.** Nothing shipped. On this branch only: the data generator from the engine ledger (`scripts/gen-validation.mjs`, `scripts/validation-words.mjs`), a half-built page (`src/ui/validation/`) and its About button. Known fault: in the running app the page stays on its loading cue (the component renders again and again and never appears). No layout was picked.

**To test.** `node --test tests/model-studies.test.ts`. Full push checks not run. Pushed to the thread's branch only, not yet seen.
