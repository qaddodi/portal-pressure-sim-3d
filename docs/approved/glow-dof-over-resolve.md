# The glow and the dive blur go over the resolved picture

Mohammad's pick 1A, 10 Dec 2026 (re-audit item B8). Mock: `look-fixes-reaudit-10dec/1-msaa-glow.png` in the project files.

## What was wrong
With 4x MSAA on, the picked vessel's glow (its lay) and the depth-of-field mix were drawn into the multisampled target, so each
covered pixel was blended four times and then resolved. Blending is linear and the resolve is an average, so the picture was the
same; the cost was four times the fill for two full-screen passes, plus a resolve of the target before the blur could read it.

## What it does now
- The scene is resolved once, by the canvas's own copy (`PostAA.resolve`), and that copy lays the vessel glow and the dof mix over
  the resolved pixels in the same pass (`COMPOSITE_FS`, post-aa.ts). The lay maths are shared with the glow's own pass
  (`GLOW_LAY_GLSL`, glow-fx.ts), so the two cannot drift.
- When the dive blur is also on, the glow still lays into the target first, because the blur must see it.
- The organ glow stays in the organs' pass: it sits behind the vessels, and laid after them it would tint their edges.
- The FXAA path (no samples) and a composite that fails to compile keep the old order.

## Proof (headless Chromium, SwiftShader, his OK 10 Dec)
Healthy, dark, 900 x 640, before and after: a picked portal vein, the dive blur forced on, and both, at most 1 of 255 apart
(316 px at 1 level for the glow, none over 1). The FXAA path: at most 1 of 255 on 1 px. Repeats of one build are identical.
Harness and picture: `look-fixes-reaudit-10dec/1a-proof/` in the project files.
