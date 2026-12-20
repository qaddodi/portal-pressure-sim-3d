# Anatomy to Lobule dive (23 Nov 2026)

Complaint (Mohammad, 23 Nov): "the anatomy -> lobule zoom is still not zooming into the correct place; especially when I'm zoomed into a different area in anatomy".

Rule now: the dive always lands on the liver's one anchor (`LIVER_PLANE` in `src/scene/lobule/frames.ts`, between the right portal vein and the IVC, owner 20 Nov), framed in the room, from whatever zoom and pan the hand had. The place is never chosen from the camera. The flight eases from the picture as it stands (rig.startDiveHand / stepDiveHand), nothing jumps on the first frame.

Rejected: choosing the place from where he looks or the nearest liver point on screen (put the lobule on the liver's rim or on a vein). Test: `tests/dive-always-to-the-liver.test.ts`.

## 24 Nov 2026 rulings (Mohammad)
- Lobule to sinusoid: the camera must not go to "crazy places" before landing. The sinusoid keeps ONE straight line on screen (rig.ts blendDive turns the aim's offset against the camera roll and lets it go linearly in the move's eased share); `tests/camera-roll-dive-path.test.ts` bounds the deviation, both ways, on Mac, iPad, iPad portrait, iPhone.
- The whole-lobule shot (`lobule`, `lobule:fit`) frames the lobule's own bounds (1.12 R by 0.98 R) in the free room, on every screen but a phone, which keeps its own box. Stations (triad, sinusoid, central) unchanged.
- Case slides: the camera stays where the last slide left it while the case card shows and the patient blends in; the slide's move starts at Next on the card (scene-link.ts; `tests/camera-case-card.test.ts`, which replaced `case-card-camera-waits.test.ts` in db6d1abd).


**Anatomy cut-over (25 Nov 2026):** approved on the old flat figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).

## 25 Nov 2026 ruling (Mohammad)
- A phone's whole-lobule shot (`lobule`, `lobule:fit`) is the lobule's own bounds wide (1.12 R a side) instead of the earlier 1.05 R: the corners' arteriole and bile-ductule dots and the tract glow were cut at the screen's edge (capture af1c51a0, iPhone Circulation 5 and Ascites 3). The hexagon is about 89 % of the room's width on a phone (was 95 %). Stations are unchanged. Test: `tests/scene-lobule-fit.test.ts`.

## 26 Nov 2026: nothing switches in the dive (Mohammad: "zooming from anatomy to lobule ... some flickering happens")
Stepping the real scene frame by frame (node) found two things that changed in ONE frame, both ways: the organ veil, switched by the view's name (off at the dive's first frame, on at the way out's landing), and the neighbours' ground (the dive frame's backdrop), whole at the frame the dive frame is switched on, so the page behind and around the body turned to the lobules' tone at once (Dark look: grey 26 to 62).
Rule now: a switch on a view is never seen. The veil goes with the organs' own fade (`veilShare`); the ground comes in with the body's dissolve (`groundStays` in micro3d/lobule3d.ts: none while the body is whole, then what the body leaves). Test: `tests/dive-nothing-switches.test.ts` flies Anatomy to Lobule and back on a Mac and a phone, and Anatomy to the Circuit and back, and bounds every frame's step.

## 26 Nov 2026 (later): the camera never flies through anything drawn (Mohammad's screen recording: "there still seems to be a black flicker")
The recording, frame by frame: four frames after the camera went through the liver's surface (itself a one-frame step from the liver's brown to the lobules' grey), one frame showed a straight-edged dark sheet over most of the screen, and the mirror of it on the way out. Root cause: the body was still about a third drawn when the camera reached the figure (it was gone only at a few lobule-fits from the lobule), so the camera flew through the liver's surface and then a vessel inside it, and each surface was cut by the camera's near plane for a frame.
Rule now: the body is gone before the camera reaches the figure's front plane (`FIGURE_FRONT_Z`, 0.26: every organ's front face and every vessel lies behind it), with a margin of 1.15 (`diveIn` in parts/dive.ts, `frontAt`). The dissolve runs from 1.9 to about 0.45 scene units from the lobule (10 frames on a Mac), the field and its ground fill the screen by then, and the lobule grows out of them as before. Test: `tests/dive-nothing-switches.test.ts` (no frame has any of the body drawn with the camera inside the figure; the organs by the dive's line lie behind the plane).

## 26 Nov 2026 (evening): a view the camera only passes through stays blurred

Mohammad: "going from anatomy to sinusoid, the lobule view should NOT come into focus and stay blurred until we get to the sinusoid view; same coming out".
The dive's whole-screen blur (`diveBlur`) and the neighbours' softness (`fieldSoft`) were functions of the camera's distance alone, so they let go at the lobule's
framing on every move that crossed it, whether the move landed there or not; the sinusoid's focus pull only began further in, so the lobule was sharp for about 0.35 s.
Now the move's two ends decide which views it only passes through (`camera/dive.ts passedThrough`, every pair of views: only the lobule, on Anatomy or Circuit <-> Sinusoid).
Over those the scene's `passHold` keeps the blur at its peak and the field soft until the sinusoid's own band is stronger and takes over (render draws the stronger of the
two), both ways. The hold is set at once from rest (where nothing shows it) and eases over `PASS_HOLD_MS` when a move is turned mid-flight. Pinned by
`tests/dive-pass-through.test.ts`.

## 30 Nov 2026: lobule <-> sinusoid eases harder (Mohammad: "zooming from lobule to sinusoid it seems is a linear motion; it shouldn't be")
Traced on a Mac: the camera's zoom was already on a log scale, but its ease was the plain cubic (log-progress at each tenth of the 1.8 s: 0.03 0.11 0.22 0.35 0.51 0.65 0.79 0.90 0.98), a top speed of only 1.5 times the average, which reads as an even glide. Now `easeInside` (rig.ts): half cubic, half quintic; both ends at rest, top speed about 1.7 times the average, crossfade still about 0.5 s. Durations and end framings unchanged. Every other dive already ran the quintic. Tests: `tests/dive-ease.test.ts`, `tests/dive-speeds.test.ts`.

Later 30 Nov (Mohammad: "still feels off ... like slow", then "YES" to the fix): the cause was the time, not the curve. 1.82 s for 4.3 doublings is 2.4 a second (peak 4.1) against Anatomy -> Lobule's 6.6 (peak 12.5). Lobule <-> Sinusoid is now 1.3 s (`DIVE_SINUSOID_MS`): about 3.3 a second, peak about 5.6, the crossfade about 0.35 s. The ease (`easeInside`) is kept.

Later 30 Nov (Mohammad still "slow" at 1.3 s; coordinator relayed yes): at 1.3 s only 5 % of the zoom happened in the first 200 ms and the last 0.33 s crept through 1.5x. Lobule <-> Sinusoid is now 1.0 s (`DIVE_SINUSOID_MS`): about 4.3 doublings a second, crossfade about 0.27 s. The ease is kept.

## 30 Nov 2026: one zoom speed for every dive (Mohammad picked Q4a of the Fable review, item 8)
Rule: every dive runs at Anatomy -> Lobule's pace, `DIVE_SPEED` 6.66 doublings of the camera's distance a second on average (camera/dive.ts). A dive's time is its zoom over that speed (`diveMsOfZoom`), measured in the room it lands in (`rig.diveZoomTo` / `diveMsTo`), so one code path times Anatomy <-> Lobule, Lobule <-> Sinusoid, Anatomy <-> Sinusoid and the Circuit <-> either, both ways, on every screen: view buttons (`showView`), slides (`showShot`), hand glides to a dive (`reachMs`, `slideMs`). On a Mac: Anatomy <-> Lobule 1.5 s (unchanged), Lobule <-> Sinusoid about 0.65 s (was 1.0 s), Anatomy <-> Sinusoid about 2.2 s (was 2.4 s); a phone's Anatomy -> Lobule is about 1.35 s (9.0 doublings).
Kept: the ease (`easeInside` inside the lobule, the quintic otherwise); the crossfades are shares of the move, so they scale with the time (Lobule <-> Sinusoid about 0.18 s). Superseded: the hand-set 1.0 s, 1.3 s, 1.8 s and 2.4 s above.
Test: `tests/dive-speeds.test.ts` flies every dive both ways on a Mac, an iPad (both ways round) and an iPhone and bounds the average speed to 6 % of `DIVE_SPEED`.

## 1 Dec 2026: Lobule <-> Sinusoid 25 % longer (Mohammad: "a little fast")
`INNER_SLOWER` 1.25 (camera/dive.ts): the one rule `diveMsOfZoom` times any dive under 7 doublings (only Lobule <-> Sinusoid) at 5.33 doublings a second instead of 6.66; every other dive unchanged. Ease kept. Mac: 0.65 s to about 0.81 s, both ways. Test: `tests/dive-speeds.test.ts`.

Later 1 Dec 2026 (Mohammad: "still fast, slower a bit"): `INNER_SLOWER` 1.5625 (25 % more again): Lobule <-> Sinusoid about 1.01 s on a Mac (was 0.81 s), 5.2-doubling phone about 1.22 s; 4.3 doublings a second on average; ease and crossfade shares kept (crossfade about 0.28 s).
