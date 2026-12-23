# iphone splash builds only first picture shaders

Logged: 22 Dec 2026 10:39 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his iPhone took 13.9 s to load (ddb249b4); 11.5 s was building shaders, against 0.3 to 0.9 s on earlier loads.
**Fix:** on a plain start the splash builds only what the first picture draws (29 shader programs, was 104); the rest are built right after the lift, and the lobule waits for them.
The 5 s stall guard no longer fires while shaders are still linking, which had frozen the cover for 6.5 s. Slide links still build everything first.
**To test:** reload on the phone with ?perf; compare "compile done" and "lift", and open the lobule.
