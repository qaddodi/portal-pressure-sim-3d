// A living-donor graft on the figure: the liver cut along the middle-vein plane, the right lobe kept and sized to the graft's volume (docs/approved/liver-graft.md).
// Pure arithmetic on the organ's vertices: what lies past the cut is drawn in onto it, so the mesh stays closed and the left lobe goes by one ease.

/** The cut's plane: a point on it, just past the cava on the figure's left, and the way the left lobe lies. It faces a little forward, so the cut surface is seen from the front. */
const AT = [-0.11, 0.72, 0.02] as const;
const N = ((): readonly [number, number, number] => { const v = [0.9, 0.06, 0.42], l = Math.hypot(...v); return [v[0]! / l, v[1]! / l, v[2]! / l]; })();
/** The middle of the cut surface, which the left lobe closes on, and how far from the plane its tip lies. */
const MID = [-0.11, 0.66, 0.0] as const, REACH = 0.85;
/** How far the cut surface swells past its plane, scene units: a soft edge, never a sheet of paper. */
const SWELL = 0.022;
/** The right lobe of a standard liver, mL: a graft of this size is drawn at the lobe's own size. */
export const RIGHT_LOBE_ML = 900;
/** What the graft is sized about: beside the cava, between the hepatic vein and the hilum, so both stay inside it. */
const PIVOT = [-0.2, 0.9, -0.05] as const;

const ease = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/** The graft's drawn size against the right lobe's, by its volume (a length goes with the cube root). */
export const graftScale = (ml: number): number => Math.cbrt(ml / RIGHT_LOBE_ML);

/** Moves the vertex at `i` of `pos` to where it is with the lobe gone by `g` (0 whole .. 1 a graft) and the graft at `s` times the lobe's size. */
export function graftPoint(pos: Float32Array, i: number, g: number, s: number): void {
  let x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
  const d = (x - AT[0]) * N[0] + (y - AT[1]) * N[1] + (z - AT[2]) * N[2];
  if (d > 0) {
    const k = 1 - ease(d / REACH), h = SWELL * Math.sqrt(Math.min(1, d / REACH));
    const qx = MID[0] + (x - d * N[0] - MID[0]) * k + h * N[0], qy = MID[1] + (y - d * N[1] - MID[1]) * k + h * N[1], qz = MID[2] + (z - d * N[2] - MID[2]) * k + h * N[2];
    x += (qx - x) * g; y += (qy - y) * g; z += (qz - z) * g;
  }
  const m = 1 + (s - 1) * g;
  pos[i] = PIVOT[0] + (x - PIVOT[0]) * m; pos[i + 1] = PIVOT[1] + (y - PIVOT[1]) * m; pos[i + 2] = PIVOT[2] + (z - PIVOT[2]) * m;
}

/** A smoothed rest normal (the outline's push, the shade's) turned onto the cut: `rest` is the whole liver's, read at the vertex's own rest place. */
export function graftNormal(out: Float32Array, rest: Float32Array, at: Float32Array, i: number, g: number): void {
  const d = (at[i]! - AT[0]) * N[0] + (at[i + 1]! - AT[1]) * N[1] + (at[i + 2]! - AT[2]) * N[2];
  const k = g * ease((d + 0.02) / 0.06);
  const x = rest[i]! + (N[0] - rest[i]!) * k, y = rest[i + 1]! + (N[1] - rest[i + 1]!) * k, z = rest[i + 2]! + (N[2] - rest[i + 2]!) * k, l = Math.hypot(x, y, z) || 1;
  out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l;
}
