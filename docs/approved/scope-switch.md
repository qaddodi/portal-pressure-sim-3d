# Scope switch (Esophagus | Stomach on the Tests card)

Approved 4 Dec 2026: "Yes do the blur one" (card pick 1, "Blurred fly-through"); then RULED 4 Dec 13:24 ET: "The scope blur transition sucks cuz it actually zooms wtf. Blur in place please". The build is blur in place; the zoom is rejected. (The mock below was the zoomed one; the first build, 2dc835d48, zoomed too and is replaced.) Mocks: /mnt/project-files/scope-switch-mocks/switch-blur-frames-2x.png and switch-blur-midframe-4x.png (node raster of the two scope shaders, not GPU frames; row "E  Blurred fly-through").

Owner's words: "Scope render transition between esophagus and stomach should be smoother. Like the render of the scope view. Mock ideas", then "I meant blur".

Cause (proved with the mock's numbers): the whole pane crossfaded in 240 ms, the old view fading out on top of the new one fading in. At the halfway frame the old picture was at 50 %, the new at 25 % and the card at 25 %: the dark screen turned grey and two scope pictures stood over each other.

Traits (4 Dec, blur in place): 640 ms (--d-fly, FLY_MS, own pace). Nothing zooms, scales or moves: both pictures stay at the same size and place. The old picture softens (0 to 10 px blur) and fades out over the new one in its last 65 %; the new one is whole underneath from the first frame (opacity 1) and comes from 10 px blur into focus, so the card never shows through. The round picture is clipped to its own circle; its bezel ring is part of the picture and softens with it. No glow, nothing goes black. The words (grade, red signs, position, figures, buttons) still fade in 240 ms. Reduce Motion: the plain 240 ms fade. The card never changes size.
Code: `.endo-views[data-swap]` rules in src/ui/tests/endo/endo.css, `FLY_MS` and the `data-swap` attribute in EndoPane.tsx. Test: tests/scope-switch-dive.test.ts (also fails if any scale, zoom, translate or rotate returns).
Rejected: a zoom of either picture ("sucks cuz it actually zooms", 4 Dec); a dip through black; blue-tinted effects (it was "blur"); today's double fade (before 4 Dec).
