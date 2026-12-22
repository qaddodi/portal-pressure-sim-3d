# fibro lobule slides rest

Logged: 22 Dec 2026 8:55 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the iPhone reading at cd45c423 (stiffness talk) showed about 52 to 60 ms of chip time a frame, and "Organs drawn" far more often than anything changed. Headless measurement found two kinds of slide drawing 60 frames a second while nothing was changing: the FibroScan probe slides (organs redrawn every frame) and the Lobule slide.
**Fix:** root cause in both: motion that never ends was reported as a change. The probe's ripple parts eased in and out (an ease is a clock hold); their birth fade is now read off the radius, the probe's loop is ambient (30 a second) and the organs' picture is kept under it. The flat lobule eased flow values nothing draws and a hair of lymph drift on every engine reading; they now land. The sinusoid's beat pace easing is part of its traffic. ?perf gains "organs' picture: drawn N times, kept for M frames". Headless: probe slides 60 to 30 figure frames and 60 to about 8 organ passes a second, Lobule 60 to 30. Phone not measured.
**To test:** stiffness talk, the FibroScan slides and "Where does the fibrosis collect?": same picture, ripples and blood still move smoothly; ?perf shows the organs' picture line. `node --test tests/b11-devices.test.ts tests/post-aa.test.ts tests/blood-beat.test.ts`.
Also: the kept-organs program (src/scene/organ-still.ts) now gives the shader test its stages and a placeholder texture; `tests/glsl-compile.test.ts` was red on the preview branch without them.
