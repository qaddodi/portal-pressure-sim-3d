// What the profile reads from the 3D engine (tool-profile.js profileOf / healthy() / before(), presenter-tools.js's ctx). The chart's inputs are fingerprints, the
// readings the tiles print (src/engine/hales/portal/fingerprint.js: pv, whvp, fhvp, ivc, ra, int, cv, hvpg, ppg, eus, `at.P` the node pressures, tipsFlow / dipsFlow):
// the engine's 'sequence' answer carries one per slide (src/ui/talk/slide-states.ts), a live frame gives the same readings (fpFromFrame).
import { tenthGap } from '../../../engine/hales/core/gap.js';
import { NODES } from '../../../engine/hales/portal/topology.js';
import type { EngineFrame } from '../../../engine/hales/host/protocol.d.ts';
import { bakedHealthy } from '../baked/store.ts';
import { engine } from '../../../engine/index.ts';
import { eusNotMeasurable, eusReason, hvpgNotMeasurable } from '../../../engine/hv-flag.ts';
import { goalOf, profileOf, type Fp, type Goal, type Prof } from './model.ts';

/** The profile's inputs from the three fingerprints a slide has: its own, the healthy one and (for `from`) the earlier state. null where the slide has no profile. */
export function profileInputs(fp: Fp | null | undefined, healthy?: Fp | null, before?: Fp | null): { p: Prof; hl: Prof | null; bf: Prof | null; goal: Goal } | null {
  const p = profileOf(fp);
  if (!p) return null;
  const hl = profileOf(healthy), bf = profileOf(before);
  const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  // (the EUS-PPG's two veins, so the chart can say what its bracket subtracts: charts/profile/eus.ts)
  return { p, hl, bf, goal: { ...goalOf(p, hl, bf), whvp: num(fp?.whvp), fhvp: num(fp?.fhvp), lpv: num(fp?.lpv), lhv: num(fp?.lhv) } };
}


/** The earlier state a slide's `from` names (before()): a slide id → that slide's fingerprint; `true` → the nearest slide before this one whose state differs.
 *  slides: the slides in order, each with its id; fpOf(id): a slide's fingerprint; index: this slide's place. */
export function beforeOf(from: boolean | string | null | undefined, o: { slides: readonly { id?: string }[]; index: number; fp: Fp | null; fpOf(id: string): Fp | null | undefined }): Fp | null {
  if (!from) return null;
  if (typeof from === 'string') return o.fpOf(from) ?? null;
  for (let j = o.index - 1; j >= 0; j--) {
    const id = o.slides[j]?.id, fp = id ? o.fpOf(id) : null;
    if (fp && fp !== o.fp) return fp;
  }
  return null;
}

/** A live engine frame as the fingerprint keys the profile reads (the frame holds the readings of the model as it stands, eased). */
// (the EUS needle's two veins, read as the engine's fingerprint reads them)
const LPV = (NODES as { id: string }[]).findIndex((n) => n.id === 'LPV'), LHV = (NODES as { id: string }[]).findIndex((n) => n.id === 'LHV');
export function fpFromFrame(f: Pick<EngineFrame, 'P' | 'Pf' | 'metrics'>): Fp {
  const m = f.metrics as unknown as Record<string, any>, P = f.Pf || f.P;
  const eusValid = !eusNotMeasurable(m);
  return {
    pv: m.pv, whvp: m.whvp, fhvp: m.fhvp, hvpg: tenthGap(m.whvp, m.fhvp, m.hvpg), ra: m.vitals?.ra ?? m.ra, ivc: m.ivc, ppg: tenthGap(m.pv, m.ivc, m.ppg),
    // (the engine's verdict first: metrics.gradients.eus is null where the left hepatic vein is shut, so no gap is worked out from the two nodes then: audit H3)
    eus: P && eusValid ? tenthGap(P[LPV]!, P[LHV]!, P[LPV]! - P[LHV]!) : null,
    lpv: P ? P[LPV]! : null, lhv: P ? P[LHV]! : null, eusValid, eusReason: eusReason(m), hvpgValid: !hvpgNotMeasurable(m),
    tipsFlow: m.tips ? m.tips.flow : null, dipsFlow: m.dips ? m.dips.flow : null,
    at: { P },
  } as Fp;
}

let healthy: Promise<Fp | null> | null = null;
/** The healthy patient's fingerprint if it is known at once (baked at build time, or worked out already). */
const healthyNow = (): Fp | null => (bakedHealthy() as Fp | null) ?? null;
/** The healthy patient's fingerprint (the presenter's `live.base`): worked out once, by the engine's own chain. */
export function healthyFp(): Promise<Fp | null> {
  const baked = healthyNow();
  if (baked) return Promise.resolve(baked);
  if (!healthy) {
    healthy = engine().sequence([{ preset: 'healthy' }]).then((r) => (r[0]?.fp as Fp | undefined) ?? null);
    healthy.catch(() => { healthy = null; });
  }
  return healthy;
}
