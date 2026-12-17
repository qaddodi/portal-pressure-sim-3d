# stain-key-every-trichrome-slide

Logged: 17 Dec 2026 1:34 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** slides that draw the lobule under the trichrome stain (Lobule 7, Lobule 3, 5 and 9 on their stains, Stiffness, MASLD) kept the dock's pressure key although the figure shows collagen and hepatocytes.
**Fix:** a slide's plan now says it is stained (`stained`, from its `layers`; hp/plan.ts), and `keyOfSlide` returns the stain key for it, the same key the Sites 5 Trichrome button shows. One rule in the one place the dock's key is chosen, so every stained slide follows.
**To test:** open Lobule slide 7 (Cirrhosis on trichrome): dock reads Collagen / Hepatocytes. `node --test tests/labels-deck-key.test.ts` (new case walks every deck).
