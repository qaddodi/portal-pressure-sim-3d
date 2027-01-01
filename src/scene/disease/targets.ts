// What the figure shows of the patient's disease, as numbers: the same rules as the figure (stage-diaphragm.js updateOrgans and easeLiver,
// stage-tubes.js, stage-clamps.js, varix-look.js), read from the engine's frame and parameters. Pure: no three.js, so the tests run it for every preset.
// The rules that carry a memory (a held step, a breath low-pass, an ease) live in follow.ts; this file is the raw target each of them chases.
import { NODES } from '../../engine/hales/portal/topology.js';
import { figureMetricsOf } from '../../engine/figure-frame.ts';
import { graftMl, isGraft } from '../../shared/graft.ts';
import { clamp } from './kit/num.js';
import { varixSize } from './kit/varix-look.js';
import { liverShrink, liverSurface } from './kit/liver-morph.js';

const NI: Record<string, number> = Object.fromEntries((NODES as unknown as { id: string }[]).map((n, i) => [n.id, i]));

/** The engine frame fields this file reads (EngineFrame has them; the host's frame carries `slow`, `bleed` and `bands` beside the typed ones). */
export interface DiseaseFrame {
  P: ArrayLike<number>; Pf?: ArrayLike<number>;
  slow?: { spleen?: number; ascites?: number };
  bleed?: { active?: boolean; site?: string | null; total?: number; G?: number; clot?: number };
  bands?: number;
  metrics?: DiseaseMetrics;
  /** the live blend while the host eases to another patient (engine/figure-frame.ts): the figure draws from it, `metrics` is the settled patient's */
  figureMetrics?: DiseaseMetrics;
}
type DiseaseMetrics = { varix?: { d?: number }; gastricVarix?: { d?: number }; bleeding?: { rate?: number } } & Record<string, unknown>;
/** The patient's parameters this file reads (scenario.js defaultParams). */
export interface DiseaseParams {
  cirrhosis?: number; liverSize?: number; splenicRx?: number; thrombus?: Record<string, number>; stenosis?: Record<string, number>; occluded?: Record<string, boolean>;
  spontaneous?: Record<string, boolean>; dips?: { on?: boolean };
}

export interface BodyTargets {
  /** cirrhosis 0..1 (params.cirrhosis, held to 1) */
  cirrhosis: number;
  /** congestion 0..1, the rise of the hepatic veins' pressure over the healthy patient's, (cvUp - 4) / 10 (stage-diaphragm.js easeLiver) */
  congestion: number;
  /** the dusk the congested liver takes, 0..0.5, from the sinusoidal pressure: clamp((psin - 8) / 16) * 0.5 */
  tint: number;
  liverScale: number;
  /** a living-donor graft's volume, mL; 0 for the patient's own liver */
  graftMl: number;
  /** the spleen's scale, grown from its upper pole (organ-axis.ts growPivot): slow.spleen / 11 */
  spleenScale: number;
  /** 0 none, 1 partial embolization (the lower part fades), 2 splenectomy (the organ is a ghost, 14% of itself); a ligated artery leaves the spleen as it is (0) */
  splenicRx: 0 | 1 | 2;
  /** the splenic artery is ligated (splenic-tie.ts draws it then) */
  splenicTie: boolean;
  /** ascites volume, mL, and how high the pool stands (fluid-step.js) */
  ascites: number;
  /** each varix's size 0 (a resting vein) .. 1 (full), from the model's own varix and gastricVarix diameters */
  varix: { VAR: number; GV: number };
  thrombus: Record<string, number>;
  bleed: { active: boolean; site: 'VAR' | 'GV'; rate: number; total: number };
  /** whole bands on the oesophageal varices (the count drawn follows it in a moment) */
  bands: number;
}

/** the normal spleen's length in cm (the engine's `slow.spleen` is a length in cm, hales/portal/explain.js) */
export const SPLEEN_BASE_CM = 11;
export const SPLENIC_GHOST = 0.14;

/** The figure's raw targets for one frame. `healthyP` is the healthy patient's node pressures (the congestion is the rise over them). */
export function bodyTargets(f: DiseaseFrame, p: DiseaseParams, healthyP: ArrayLike<number> | null): BodyTargets {
  const PA = f.Pf ?? f.P;
  const psin = Math.max(PA[NI.SIN_R]!, PA[NI.SIN_L]!);
  const hp = healthyP;
  const cvUp = hp ? Math.max(PA[NI.CV_R]! - hp[NI.CV_R]!, PA[NI.CV_L]! - hp[NI.CV_L]!) : 0;
  const c = Math.min(1, p.cirrhosis ?? 0), g = clamp((cvUp - 4) / 10, 0, 1);
  const m = figureMetricsOf(f) ?? {};
  return {
    cirrhosis: c, congestion: g, tint: clamp((psin - 8) / 16, 0, 1) * 0.5,
    liverScale: liverShrink(c, g), graftMl: isGraft(p) ? graftMl(p) : 0,
    spleenScale: (f.slow?.spleen ?? SPLEEN_BASE_CM) / SPLEEN_BASE_CM,
    splenicRx: (p.splenicRx === 2 ? 2 : p.splenicRx === 1 ? 1 : 0), splenicTie: p.splenicRx === 3,
    ascites: f.slow?.ascites ?? 0,
    varix: { VAR: varixSize('VAR', m.varix?.d as number), GV: varixSize('GV', m.gastricVarix?.d as number) },
    thrombus: { ...(p.thrombus ?? {}) },
    bleed: { active: !!f.bleed?.active, site: f.bleed?.site === 'GV' ? 'GV' : 'VAR', rate: m.bleeding?.rate ?? 50, total: f.bleed?.total ?? 0 },
    bands: f.bands ?? 0,
  };
}

/** What the stomach holds when blood fills the whole lumen, mL: the figure's own 1.5 L (blood.js poolFill reached 1 there). */
export const STOMACH_BLOOD_ML = 1500;
/** The pool's least fill, so the first blood still shows as a puddle. */
export const PUDDLE_FILL = 0.12;
/** How full the bleed's pool is (0..1) for the blood lost so far: THE VOLUME'S SHARE of what the stomach holds, a puddle at first, the whole lumen at 1.5
 *  L. The pool is a volume of blood in a stomach of fixed size, so its share of the lumen
  *  grows in step with the blood lost (Mohammad, 26 Nov: "the stomach is too full of blood"). The rule is the square root of that share, which
  *  doubles a small bleed's fill (400 mL read as 52% full, not 27%); the 3D stomach, drawn
 *  whole and opaque, shows that as a stomach brimming with blood. */
export const poolFill = (total: number): number => Math.min(1, Math.max(PUDDLE_FILL, Math.max(0, total || 0) / STOMACH_BLOOD_ML));

export { liverSurface };
