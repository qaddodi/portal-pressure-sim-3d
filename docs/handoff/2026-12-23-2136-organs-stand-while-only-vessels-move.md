# organs stand while only vessels move

Logged: 23 Dec 2026 9:36 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** for about 25 s after a patient is made cirrhotic the figure redraws every organ in nearly every frame, also in frames where only a vessel or a lens moved.
**Fix:** the organ pass's content is read each frame (scene/organ-veil/scene-key.ts, the flow marks' uniforms left out); when it reads as a frame ago, the kept organs are laid.
Locally the organs are now reused on 5% of those frames in the first 8 s, 20% from 8 to 16 s and 38% from 16 to 24 s (before: under 10%). The rest really do reshape the liver.
**To test:** `node --test tests/post-aa.test.ts`. A reused frame and a freshly drawn one match on the organs (checked in a headless browser).
