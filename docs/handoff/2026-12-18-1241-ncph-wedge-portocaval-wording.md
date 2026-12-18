# ncph wedge portocaval wording

Logged: 18 Dec 2026 12:41 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the NCPH wedge slide called the portal vein minus vena cava number "a PPG" from "direct portal pressure measurement"; the next slide's EUS-PPG is a different subtraction (left portal vein minus left hepatic vein), so two values looked like one measurement.
**Fix:** the wedge line and check answer now say the portal vein reads {pv}, {ppg} above the vena cava; its notes name the porto-caval gradient and how the EUS one differs. The EUS slide gains a portal vein tile and line so the absolute pressure sits beside the EUS-PPG (notes: the December mixed-cohort study is no PSVD threshold).
**To test:** open Presinusoidal PH, slides 3 and 4: the wedge line has no "PPG of"; the EUS slide shows three tiles. `node --test tests/card-say-agree.test.ts`.
