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

## What cel shading means here
Mohammad, 4 Dec 2026, 11:31 UTC: "Cel shading does not mean never visible tone steps." The old line in HUMANIZED-DESIGN s5 ("smooth shading, never visible tone steps, rings or terraces") and the project instructions' Cel shaded wording are no longer the definition; s5 now says so. Visible tone steps are allowed where they are built today. The ink stays crisp, the cirrhotic liver stays cel15, hepatocyte C1 stays flat cel. The review findings F-01 and F-02 (`reviews/2026-12-04-ui`) are ruled "keep"; do not build them.

## Not touched
Same day, same message thread: "Also don't change the pressure colors." This ruling changes no colour; the pressure ramp (`lenses/pressure-ramp.ts`) is as it was, and the colour-status mock M2 must not move it.
