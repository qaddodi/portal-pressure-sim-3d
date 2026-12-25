# bleeding slides keep organs

Logged: 25 Dec 2026 12:47 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a bleeding slide, and many slides with the model running, drew every organ again in nearly every frame (iPhone timing, 25 Dec), because the blood in the stomach or a vein behind the organs changes there.
**Fix:** the organs' picture is kept, and only the parts of it that changed are drawn again, by the same draws under a scissor (`src/scene/organ-parts.ts`, `organ-still.ts`, the bleed's part in `organs/pool-region.ts`).
Whole organ redraws in 5 s: variceal bleed 4, 145 to 4 of about 146; variceal bleed 10, 187 to 8; gastric varices 12, 102 to 4; HVPG 3, 16 to 4.
A thing that moves, reshapes, appears or goes still draws the whole pass, as does a change that covers over 45% of the picture.
The list of which systems leave the organs alone (`sparesOrgans`) and the clock's `figureSceneOnly` are gone: what is drawn is compared, thing by thing.
**Looks:** unchanged. The kept picture against a whole redraw, byte by byte: 0 pixels differ on 11 slides and turns at iPhone size.
On a 4x-sampled desktop, variceal bleed 4 differs in about 185 pixels by at most 4 of 255 where the ascites meets an organ: the pool over kept organs has been laid that way since 23 Dec.
**To test:** `node --test tests/post-aa.test.ts tests/stream-inside.test.ts`.
**Could still be wrong:** frame times on his phone are not measured; the redraw counts are from a software renderer. A thing whose look changes through something the key does not read would stand still until the next whole draw.
