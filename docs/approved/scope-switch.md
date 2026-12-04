# Scope switch (Esophagus | Stomach on the Tests card)

Approved 4 Dec 2026: "Yes do the blur one" (card pick 1, "Blurred fly-through"). Mocks: /mnt/project-files/scope-switch-mocks/switch-blur-frames-2x.png and switch-blur-midframe-4x.png (node raster of the two scope shaders, not GPU frames; row "E  Blurred fly-through").

Owner's words: "Scope render transition between esophagus and stomach should be smoother. Like the render of the scope view. Mock ideas", then "I meant blur".

Cause (proved with the mock's numbers): the whole pane crossfaded in 240 ms, the old view fading out on top of the new one fading in. At the halfway frame the old picture was at 50 %, the new at 25 % and the card at 25 %: the dark screen turned grey and two scope pictures stood over each other.

Traits: 640 ms (--d-fly, FLY_MS, own pace). The old picture zooms toward its centre to 2.6x while softening to a 12 px blur and fades out in its last 30 %; the new one is invisible and blurred (8 px) until 35 % of the time, then comes into focus. The round picture is clipped to its own circle so its outer edge stays crisp; no glow, nothing goes black. The words (grade, red signs, position, figures, buttons) still fade in 240 ms. Reduce Motion: the plain 240 ms fade. The card never changes size.
Code: `.endo-views[data-swap]` rules in src/ui/tests/endo/endo.css, `FLY_MS` and the `data-swap` attribute in EndoPane.tsx. Test: tests/scope-switch-dive.test.ts.
Differs from the mock: the mock advanced the oesophagus shader's depth (the Z-line coming up) and drew a radial blur; the build zooms the finished picture and blurs it (CSS), because the old picture is a finished canvas by the time it leaves. The new stomach comes in at its own size (no 1.3x settle) so its bezel ring is never cropped.
Rejected: a dip through black; blue-tinted effects (it was "blur"); today's double fade.
