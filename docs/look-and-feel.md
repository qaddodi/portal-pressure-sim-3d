# Look and feel: Portal Pressure in 3D

> Version 1 (19 Nov). Where it differs from `docs/HUMANIZED-DESIGN.md`, a sheet in `docs/approved/`, `docs/decisions.md` or the code, those win.

19 Nov 2026, version 1, written for the HVPG slice. The live mocks are `mocks/slice-mocks.html`
(https://claude.ai/artifact/74tCejAXQrfgeSh63L26ZD): deck title, slide with cards, the sideways iPhone wallet and a vessel highlight, in all
five looks. The anatomy in them is procedural placeholder art; everything else (type, colour, cards, ink, motion, layout) is what this spec
asks for. The mocks have not been run in the cloud (your no-headless rule), so look at them on your devices.

Decided on 19 Nov: React with React Three Fiber; placeholder anatomy now, with a medical 3D artist commissioned in parallel; cards and all
teaching text as web text over the 3D, on one shared clock.

## 1. The six rules, applied

| Rule | What it means for this look | How we will know |
|---|---|---|
| Production level | No pop-in, no flash of unstyled cards, no frame where a label lags the picture, no blank canvas while loading | The done bar in `slice-plan.md`, checked on your devices |
| Intuitive | The camera always frames what the slide talks about, in the room the cards leave free; the viewer never gets lost (shots plus a small orbit, ±25°) | A first-time viewer can say what they are looking at on each slide |
| Elegant | Few tones, one ink, one card style, one motion curve; no effect that is not teaching something | Nothing on screen without a job |
| Beautiful | An illustrated atlas, not a game: muted organ tones, clean ink, flat light | Across looks, the figure reads as one family |
| Humanized | Hand-tuned bands and ink weights per look; clinical words written for physicians; numbers say what they mean ("≥10 · CSPH") | Colour is never the only signal |
| Performant | 60 fps on your iPhone during motion; nothing drawn when nothing moves | `?perf` on the device (`slice-plan.md`) |

## 2. Cel shading recipe

| Part | Organs | Vessels | Small parts (catheter, balloon, varices) |
|---|---|---|---|
| Tone bands | 3 | 2 | 2 (hard step kept, ruled 4 Dec 2026) |
| Band edge | Soft by one pixel (`fwidth`), never blurry | same | same |
| Shadow tone | Base colour × 0.62 on Light and Soft, × 0.50 on Dark, Navy and Black, then 8% toward the ink | same | same |
| Rim light | Thin, lit side only, +0.10 | same | same |
| Specular | None (organs are matte) | One hard dot, +0.32 (wet look) | One hard dot |
| Flow marks | N/A | Chevrons (option A, section 11) that point and move the way the engine's flow goes; reversed flow turns orange | N/A |
| Light | One fixed light from upper left front; no cast shadows; no ambient occlusion | | |

**Organ depth and organ fill (Settings > Figure depth, 3D only, a deliberate step beyond the plain figure).** *Organ depth* adds a baked tuck term (`organs/organ-depth.ts`: one byte per vertex, worked out at load from creases and from where one organ meets another) and a soft light from the screen's upper left to the organ painter, in three soft steps in the look's own `og-dark` and `og-light`; off, the painter is the plain one. *Organ fill* chooses the see-through wash (default, the layer's opacity) or solid (the same colour pre-mixed against the page and laid opaque). They are independent switches; both are uniforms (`depthAmt`, `solid`) eased on the clock (`organs/organ-settings.ts`).

**Living fluid (Settings > Figure depth > Living fluid, `useSettings.fluidSurface`, on by default; 20 Nov, owner picked options A + B + C).** The ascites water (`scene/disease/ascites.ts`, from 21 Nov one inflated hull: `ascites-hull.ts` lays it, `ascites-hull-glsl.ts` `HULL_VS` / `HULL_FS` draw it, shared numbers in `ascites-pool.ts`; the old extruded box, shell and top are gone) is one program (materials `pool-hull-back` / `pool-hull-front`; a refused shader hides it, `scene/gl/shader-guard.ts`) with the depth under its own surface (`aD`) and the distance to the belly wall (`aW`) per vertex. Always on: the surface ripple (two sines, phase running with the eased flow rate, so Pause stills it; Reduce Motion holds it flat). With the switch on: the water fades out over `FEATHER_PX` screen pixels before the wall instead of ending in two ruler lines (A), the surface climbs the wall `CLIMB_PX` pixels and the ripple rests against it (A), a pale rim lies just inside the wall (C), a crisp pale line rides the surface and deep water turns a richer amber without more alpha (C), and the surface tilts a little while the level moves, a damped swing driven by its speed that always settles (B). Off is the hard-edged pool. The switch glides (`LIVING_TAU`); **Sizes are CSS pixels, not figure units** (the first pass used figure units and was about a pixel each on an iPhone, 0.6 px per unit: the owner saw a flat muddy wash); the vertex shader finds the pixels per unit from the projection and the canvas height (`uRes`, the scene's `res`) and the ripple is enlarged on a small figure (`rippleBoost`). A glassy sheen tops the water, and deep water is saturated, not darker. Every number lives once in `ascites.ts`, `poolLift` is the vertex shader's sum in JS for `tests/ascites-living.test.ts`.

The body plate behind the organs is a flat shape in `--organ-body`, no shading, no ink, so the figure reads as a plate in a book.

## 3. Ink

Ink is a back-face copy of each object pushed out by a width in **screen pixels**, so lines stay the same weight at every zoom.

| Object | Mac and iPad | iPhone |
|---|---|---|
| Liver, spleen | 1.8 px | 1.6 px |
| Stomach, bowel, heart | 1.5 px | 1.4 px |
| Vessels | 1.2 px | 1.2 px |
| Catheter, varices | 0.9 to 1.1 px | same |
| Picked vessel (highlight) | +1.6 px | +1.6 px |

| Look | Ink colour |
|---|---|
| Light | `#3B2C22` (the app's casing colour) |
| Soft | `#33251A` |
| Dark | `#0E0B09` |
| Navy | `#05080F` |
| Black | `#000000` (organ tones separate from the black ground) |

Where two same-colour tubes join, the ink of one hides inside the other, so joins are seamless. A crease line at joins comes later from the
screen-space edge pass on Mac and iPad only.

## 4. Palette per look

UI tokens are the current app's (`styles/tokens.css` on the preview branch). 3D tones are the app's organ and vessel tokens; the two
marked * are proposed, slightly deeper for contrast against the Soft ground.

| Token | Light | Soft | Dark | Navy | Black |
|---|---|---|---|---|---|
| Background | `#F1EBE0` | `#DDD0B9` | `#1A1917` | `#0E1422` | `#000000` |
| Card surface | `#FCF9F3` | `#F0E9DC` | `#242321` | `#161E30` | `#0D0D0E` |
| Text | `#1B1710` | `#1F1A12` | `#EEEBE5` | `#E9EDF6` | `#F4F4F5` |
| Text 2 | `#463F34` | `#463E31` | `#B7B1A8` | `#A9B2C7` | `#B6B6BC` |
| Accent | `#2E4BB8` | `#3652B8` | `#7C9BFF` | `#7C9BFF` | `#7C9BFF` |
| OK / caution / danger | `#157A58` `#B07A0A` `#C23F2A` | `#0F6B57` `#845200` `#AA3622` | `#34C38F` `#F0B43C` `#F2634D` | same as Dark | same as Dark |
| Body plate | `#E8DFD0` | `#CEC6B7` | `#262421` | `#1A2238` | `#0F0F11` |
| Liver | `#905B49` | `#774433` | `#A88C82` | `#A88C82` | `#A88C82` |
| Spleen | `#7A5F78` | `#634962` | `#93889A` | same | same |
| Gut, stomach | `#AF826E` `#A67A6C` | `#956A57` `#8D6255` | `#AC9289` `#A99088` | same | same |
| Heart | `#9D575C` | `#834046` | `#AE8387` | same | same |
| Portal veins | `#B8326F` | `#A8306A`* | `#E06AA2` | same | same |
| Systemic veins | `#3F7FCB` | `#3A74B8`* | `#79AEEF` | same | same |

Pressure colours and cut-offs stay as in the engine (`pressure-cuts`: HVPG and PPG amber over 5, red from 10) and always come with words.

## 5. Type

The one place is `docs/approved/type.md` (23 Nov 2026): two fonts (Inter for the interface and numbers, Fraunces for titles and names), weights 400/500/600, three trackings, a 12 px floor, the sheet ladder (`--t-*`) and the card ladder (`typeFor()` in `src/ui/layout/device.ts`). Numbers are tabular and lining everywhere.
`tests/type-vocabulary.test.ts` holds it for every stylesheet we own. The earlier table here (body 17, data 13, kicker 11 caps +.09em, big number 40) did not match the code and is gone.

Text **never shrinks to fit**. When a card does not fit, the figure gives up room, then the card splits into pages; nothing scrolls inside a card,
and no card is taller than the screen.

## 6. Cards

- "Soft lift" (your 19 Nov pick): card surface, 1 px hairline in the text colour at about 12%, radius 16, a two-layer shadow in the look's
  shadow colour. **Glass (owner, 19 Nov 2026: "the UI should match 2D"):** cards, the pill, the wallet strip and the settings panel are frosted: the figure behind blurred at 22 px with a little saturation, under the surface at 66 %. Settings > Blur effect, On by default on every device;
  Off (`html[data-noglass]`) keeps the same 66 % tint with no blur (1 Dec 2026; it was an opaque surface, which showed as black slabs). The browser's backdrop blur does it, on the compositor behind each card, so the glass is the card's own place every frame.
- Padding, widths and type are set per screen: see `docs/card-parity.md` (the earlier 24 to 26 px, 430 px and 330 px are gone).
- A card appears only when its content is laid out and its fonts are loaded; text never appears before its card.
- Tags (labels on the figure): superseded 22 Nov. Never a pill with a dot; see `docs/HUMANIZED-DESIGN.md` sections 0 and 6.

## 7. Motion

One clock drives everything, in this order: engine frame, tweens, camera, render, tag positions.

The times and curves live in one place, `src/ui/motion.ts` (D_FLIP 120, D_SMALL 240, D_SURFACE 420; CARD_OUT_MS 340, CARD_IN_MS 520; EASE_ARRIVE, EASE_MOVE, EASE_IN, EASE_RAIL),
with `tokens.css` and `shell/global.css` as their CSS face; the camera's times are its one timing table, `src/scene/camera/slide-time.ts`. This table names them; it types no number of its own.

| Move | Time | Curve | Notes |
|---|---|---|---|
| Camera, a slide or a step | `slide-time.ts` guided, 800 to 1400 ms by reach | `easeCamera` (the quintic smootherstep) | A dive takes the one dive speed; a hand's move 480 to 900 ms |
| Camera, a room change from rest | ROOM_MS = CARD_IN_MS (520 ms) | `easeCamera` | Lands with the card that opened (review A8-14) |
| Card, on a slide change | CARD_SLIDE_OUT_MS 220 / CARD_SLIDE_IN_MS 360, 16 px of travel | EASE_RAIL | The owner's 22 Dec pick (HUMANIZED-DESIGN §2): transform and opacity only |
| Card opens, closes or moves place otherwise | CARD_OUT_MS 340 / CARD_IN_MS 520 (`--d-card-in`) | EASE_RAIL | The owner's 340/520 |
| Card height glide | D_SURFACE 420 | EASE_ARRIVE | A reveal: clip on the card, the plate scaled |
| Lens change | LENS_MS 420 | in-out cubic | One fade for every view (`scene/lenses/fade.ts`) |
| Chart's new numbers | D_SMALL 240 | EASE_ARRIVE | `charts/painter.ts` CHART_BLEND_MS |
| Tags during a camera move | `scene/labels/alpha.ts` | the crossing weights (smootherstep) | Labels fade between spots, never slide |
| Number change | 0.4 s roll (`--d-roll`) | EASE_ARRIVE | One roll time app-wide |
| Flow marks | Engine speed | constant | Never backward unless flow reverses |
| Idle | Nothing drawn | | Rendering stops when nothing moves |

**One stall rule.** A stalled frame counts at most MOTION_HITCH_MS of motion (`f.motionDt`, or `clock.motionAt()` for a move that reads its progress from a start time): every timed
ease (`Ease`, the lens fade, the menu glide, the chart blend, the card rail) pauses where it stood and never jumps.

**Reduce Motion** (`src/ui/a11y/motion.ts` `motionFor`): nothing is skipped. A fade stays a fade (240 to 420 ms); a move that travels becomes a fade in place; a height change keeps a short
clip-only reveal (D_SMALL); what the hand moved settles, and the camera glides, in the short form (REDUCED_MOVE_MS, 300 ms). WAAPI travel goes through `stillFrames`.

## 8. Layout and the camera

**Room first.** Cards take their room, then the camera frames the subject in the free room left over by shifting the projection centre. The art
is never squeezed and the camera never fights the cards.

| Device | Layout |
|---|---|
| Mac, iPad landscape | Teaching card top left; data card bottom right; figure in the rest |
| iPad portrait | Teaching card top; data card bottom; figure between |
| iPhone portrait | Figure on top; one card as a sheet at the foot; tap a vessel to pick it |
| iPhone landscape | **Wallet**: a 330 px column inside the 59 px safe area; one card centred, the other as a 44 px strip at the foot; tap or swipe to swap; figure on the right |

Safe areas are always respected (59 px at the sides in landscape, 59 top and 34 bottom in portrait).

## 9. Vessel highlight

A selection is a **glow, not an outline** (owner, 20 Nov: "instead of an outline, make it a glow"): a soft halo in the item's own tone (lifted on the dark looks), brightest at its edge and thinning to nothing a short way
out. The picked vein, shunt or TIPS (every piece the engine cuts it into) glows along its own course and **fades away toward both ends** (nothing but the tapped vessel; 2.4 scene units downstream once lit the cava, the shunts
and every collateral); a tapped organ, a slide's pinned organ and a tapped lobule part glow the same way. It eases in and out, and the vessel lifts a hair. Nothing is outlined thicker or recoloured. `src/scene/glow.ts` (vessels),
`organs/glow-mask.ts` (organs: a mask of the organ, blurred by the same glow-fx.ts pipeline at the same sigma, laid behind the vessels), `lobule/mark.ts` (the lobule's ribbon). The Circuit lays the vessels out afresh and shows no glow. **Nothing else is dimmed.** The data card
names the vessel, its pressure and flow, and the gradient with words ("PPG 14 · high").

## 10. Contrast

- Body text at least 4.5:1 against its card in every look; small data text at least 4.5:1; ink at least 3:1 against the organs it outlines.
- Every colour signal also has words or a shape (pill text, labels, flow direction).
- The Soft look's two proposed vessel tones (section 4) exist only for contrast; confirm or reject them.

## 11. Look questions: answers (Mohammad, 19 Nov, 2:23 PM ET)

1. **Bands:** 3 on organs, 2 on vessels, as in the mocks. Decided. Re-ruled 4 Dec 2026 ("Keep today's hard step"): the bands and their one-pixel step stay; `docs/approved/cel-tone-steps.md`.
2. **Ink weight:** as in section 3. Decided for now; can change later.
3. **Soft look:** the two deeper vessel tones (`#A8306A` portal, `#3A74B8` systemic) are accepted.
4. **Flow marks:** option A (Mohammad, 19 Nov, 2:28 PM ET). Final. Options B to D were never kept; Settings offers only the chevrons on every vessel or on the main routes (docs/approved/show-menu.md).

| Option | What it looks like |
|---|---|
| **A (chosen)** | Chevrons in the figure's colours (black on light vessels, cream on dark, orange when reversed), on the vessels the slide talks about and the picked vessel; the rest still |
| B | The same chevrons on every vessel, fainter on the vessels the slide does not mention |
| C | Soft light bands (as in the mocks) on every vessel, speed from flow |
| D | Marks run only for a few seconds after a change (a new preset, a slider, a treatment), then fade, so the still figure is calm |
