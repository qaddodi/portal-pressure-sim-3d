# Where the scope comes in (the endoscope on the anatomy figure)

Ruled 4 Dec 2026. Mohammad: "Also the scope shouldn't come from off screen. Should come from the upper fade of the esophagus, that's the highest we can see the scope on anatomy figure."

Cause: the scope's way starts above the figure (figure y -175). Only the shaft wore the esophagus's top fade (3 Dec); the bending section, the tip, the lens and lights and the tip's light were drawn whole wherever they were, so the tip travelled in from off the top of the figure.

Traits:
- Every part of the scope wears the esophagus's own top fade (figure-frame.ts ESO_FADE_BASE, the straight ramp from figure y 40 whole to -40 gone): the shaft, the bending section and the tip along their length, the small parts at the tip end and the tip's light by the tip's share. Fade to nothing, never to black. Nothing of it shows above the fade.
- From rest the tip is laid at once where the esophagus is gone (`scopeEntryD`, scope.ts) and gathers its pace from there, so it appears out of the fade and advances; on its way out it travels up into the fade and is put away there.
- One class (EndoScope) draws the scope for every job: the Endoscopy card and its slides, the Stomach site's retroflexion, the EUS-PPG and its slides, the glue slide, slides that stand it at its station. Every look and screen size.

Test: tests/scope-enters-at-fade.test.ts (walks every job frame by frame).
