# organs kept while only dots move

Logged: 21 Dec 2026 11:13 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone runs hot and slows. The idle body view was drawn whole, organs and all, many times a second to move the flow dots.
**Fix:** when only the flow marks have moved, the organ pass's picture is laid back and only the vessels are drawn (scene/organ-still.ts). Any other frame draws as before. Headless: a kept and a whole frame differ by more than 8/255 in 10 to 33 pixels, at one spot; an idle frame on SwiftShader takes about half as long without the organ pass. Not measured on a phone. Nothing is saved while the patient is changing.
**To test:** `node --test tests/post-aa.test.ts`; on a device, leave the body view still and watch ?perf's idle frames.
