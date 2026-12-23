# cover veins join smoothly

Logged: 22 Dec 2026 10:16 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "the SMV-SV -> PV confluence is not smooth; there's like a nub" (his screenshot of the loading picture). Each vein was its own stroke, so the wider trunk's round end stuck out at the join.
**Fix:** scripts/gen-cover-art.mjs now draws the veins as one shape: every join takes a matched width and its inside corners are curves. Colours match where a vein meets another's side. The real 3D figure has no nub there. Launch pictures redone.
**To test:** reload and look where the splenic vein meets the portal vein while it loads. Chrome only so far, not Safari.
