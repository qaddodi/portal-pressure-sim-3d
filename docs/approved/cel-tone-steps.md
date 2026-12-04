# Cel tone steps: keep the hard step (ruled 4 Dec 2026)

Status: **ruled by Mohammad, 4 Dec 2026 (11:14 UTC), on the card "Pick the smooth cel shading ramp for vessels, organ depth and the blood pool": "Keep today's hard step".** Nothing was built; this sheet records the ruling.

## The ruling, in his words
"Keep today's hard step." It covers the vessels' two-tone step, Organ depth and the blood pool's bands, as the code draws them today.

## What stays (the reference is the code at the time of the ruling)
- Vessels: two flat tones, one antialiased step `CEL_STYLE.EDGE_PX` (1 device px) wide at `VESSEL_STEP_AT` (`src/scene/cel-style.ts`, `cel-glsl.ts`).
- Organ depth and the pool's three bands as in `organ-shader.ts` and `pool-level.ts` (`POOL_BANDS`).
- Toon objects and the painted lobule and sinusoid plates keep their stepped bands (`cel-quant.ts`, `materials/shaders.ts`, `bleed.ts`).
- `tests/cel-edge-width.test.ts` stays a one-pixel ceiling on the edge; it does not become a ramp floor.

## What he rejected
Smoothing the step, in the three mocks he was shown (`/mnt/project-files/mocks/2026-12-04-smooth-cel/`): A soft shoulder, B soft ramp (the recommended one), C full gradient.

## How this meets HUMANIZED-DESIGN s5
Section 5 says "smooth shading, never visible tone steps, rings or terraces". His ruling is newer and wins for the tone step above: the crisp one-pixel antialiased step is the cel look. Everything else in s5 still holds: the ink stays crisp, no rings, no terraces made of soft plateaus, the cirrhotic liver stays cel15, hepatocyte C1 stays flat cel. The review findings F-01 and F-02 (`reviews/2026-12-04-ui`) are ruled as "keep"; do not build them.
