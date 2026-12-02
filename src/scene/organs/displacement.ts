// What an organ's outline hull can push a vertex beyond the organ's rest sphere (GFX-12, bounds.ts). The fill never moves; the hull (ORGAN_INK_VS) is pushed out along its
// smoothed normal by its width, which is set in
// the figure's units (so it scales with the figure, as 2D's does) and never under one device pixel: the units are a fixed share of a scene unit, and the floor is one CSS px
// at most. The seat (the AO halo) is the same hull, wider.
import type { ShaderMaterial } from 'three';
import type { Displacement } from '../bounds.ts';

/** The figure's units in one scene unit: the `300.0` in ORGAN_INK_VS (held by tests/bounds.test.ts). */
export const ORGAN_FIGURE_UNITS = 300;

export function organDisplacement(ink: ShaderMaterial, seat: ShaderMaterial | null): Displacement {
  const u = ink.uniforms;
  return {
    world: () => (Math.max(u.px!.value as number, (seat?.uniforms.px?.value as number | undefined) ?? 0) + Math.abs((u.hiPx?.value as number | undefined) ?? 0)) / ORGAN_FIGURE_UNITS,
    px: () => 2,
    mapMoves: false,
  };
}
