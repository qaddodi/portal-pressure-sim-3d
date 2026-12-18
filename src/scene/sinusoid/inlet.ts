// The sinusoid's inlet: the last patent portal venule, its focal narrowing and the funnel into the first channel (docs/approved/sinusoid-inlet.md).
// Pure numbers in micrometres along (x, portal end left) and across (half widths): the 3D scene draws from them, the traffic keeps inside them.
import { UM } from './layout.ts';
import { clamp } from '../../shared/num.ts';

/** Places and sizes (µm): the funnel meets the lining at `xJ`, clear of the sieve plates and nuclei (layout.ts SEED); the lumen is narrowest over `xN`; `patent`, `outer`: half widths. */
export const INLET = { xJ: -19.5, xN: -42, w: 6.5, patent: 6.6, outer: 8.6 } as const;
/** The funnel opens over FUNNEL µm before `xJ`, the wall tapers over TAPER. */
export const FUNNEL = 14, TAPER = 16;
/** The stretch the part is built over: far upstream to a micrometre into the sinusoid, under its own lining. */
export const INLET_FROM = -200, INLET_TO = INLET.xJ + 1;

/** The state it is drawn from (view `cur`, eased): `inl` how much shows, `inr` the lumen against whole, `inOpen` 1 open to 0 closed (no lumen). */
export interface InletState { inl: number; inr: number; inOpen: number }
export const INLET_REST: InletState = { inl: 0, inr: 1, inOpen: 1 };

export const inletOn = (S: Pick<InletState, 'inl'>): boolean => S.inl > 0.004;

const smooth01 = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The venule's lumen half width at `x`: whole, narrowed by `inr * inOpen` over the stenosis (closed: none), opening in the funnel to the sinusoid's `h`. */
export function venuleLumen(x: number, S: InletState, h: number): number {
  if (x >= INLET.xJ) return h;
  const rn = clamp(S.inr, 0, 1) * clamp(S.inOpen, 0, 1);
  const g = Math.exp(-(((x - INLET.xN) / INLET.w) ** 4));
  const r = INLET.patent * (1 - (1 - rn) * g);
  return lerp(r, h, smooth01((x - (INLET.xJ - FUNNEL)) / FUNNEL));
}
/** The wall's outer half width at `x`: kept whole, then tapering into the sinusoid's lining (`h` + the endothelium) at the junction. */
export const venuleOuter = (x: number, h: number): number => (
  x >= INLET.xJ ? h + UM.endo : lerp(INLET.outer, h + UM.endo, smooth01((x - (INLET.xJ - TAPER)) / TAPER)));

/** The lumen half width the blood runs in at `x`, `h` the sinusoid's own there: the inlet's while it shows (eased in by `inl`). */
export const inletLumen = (x: number, S: InletState, h: number): number => (
  x >= INLET.xJ || !inletOn(S) ? h : lerp(h, venuleLumen(x, S, h), clamp(S.inl, 0, 1)));
/** The wall's outer half width at `x` while the inlet shows: it grows out of the sinusoid's lining as `inl` rises. */
export const inletOuter = (x: number, S: InletState, h: number): number => lerp(h + UM.endo, venuleOuter(x, h), clamp(S.inl, 0, 1));

/** How far into the venule `x` lies (0 in the sinusoid, 1 well upstream of the funnel): what rides in it rises out of the trough onto the lumen. */
export const inVenule = (x: number, S: Pick<InletState, 'inl'>): number => (
  inletOn(S) ? clamp(S.inl, 0, 1) * smooth01((INLET.xJ + 1 - x) / (FUNNEL + 1)) : 0);

/** The share of a cell or albumin bead, by its fixed draw `d` (0..1), that fits through the lumen at `x`: the lumen's width against the sinusoid's keeps
 *  that share of the draws, so a narrowed lumen thins the stream, a closed one stops it, and the sinusoid past the funnel is whole. */
export function inletFlux(x: number, S: InletState, h: number, d: number): number {
  if (!inletOn(S) || x >= INLET.xJ) return 1;
  const keep = clamp(inletLumen(x, S, h) / Math.max(h, 1e-3), 0, 1) ** 0.8;
  return clamp((keep - d) * 6 + 0.5, 0, 1) * Math.min(1, keep * 10);
}
