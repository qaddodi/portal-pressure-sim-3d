// The screen, spoken table and print all ask for the same exam. A slide can be several frames ahead
// of the moving model. Never combine one patient's diameter with another patient's grade or bands.
import { atRest } from '../../../scene/labels/settled.ts';
import { gastricUp } from '../../../engine/hales/portal/scenario.js';
import type { ScopeRecord } from '../../../shared/scope-record.ts';
import { metricsOf } from '../frame.ts';
import type { VarixPin } from '../slide/pin.ts';
import { scopeRatio, type ScopeIn } from './motion.ts';
import type { EndoOpt } from './readings.ts';

type Any = any;

export function scopeExam(f: Any, pin: VarixPin | null): ScopeRecord | null {
  if (pin?.scope) return pin.scope;
  const m = metricsOf(f);
  if (!m?.varix) return null;
  // A legacy bake can use the model's grade only after the frame has settled on that slide.
  if (pin) {
    const at = pin.fp?.at as { Q?: ArrayLike<number> } | undefined;
    if (f.morphing || !pin.fp || !(f.Pf ?? f.P) || !at?.Q?.length || at.Q.length !== (f.Qf ?? f.Q)?.length || !atRest(f, pin.fp)) return null;
  }
  return { varix: pin ? { ...m.varix, d: pin.d } : m.varix, bands: f.bands ?? 0, ...liveOverlay(f, m) };
}

export function liveOverlay(f: Any, m = metricsOf(f)) {
  return { bleed: f?.bleed, params: f?.params, rate: m?.bleeding?.rate, hr: m?.vitals?.hr ?? m?.hr };
}

export function fieldInput(exam: ScopeRecord, opt: EndoOpt, snap: boolean): ScopeIn {
  const vx = exam.varix;
  return { d: vx.d, ratio: scopeRatio(vx), air: vx.air, bands: exam.bands, snap, airOpt: opt.air, redOpt: opt.red };
}

export function overlayInput(exam: Pick<ScopeRecord, 'bleed' | 'params'>, still: boolean, dt = 0) {
  const bleedNow = !!(exam.bleed?.active && exam.bleed.site === 'VAR');
  return { balloon: !!exam.params?.balloonEso, shut: gastricUp(exam.params || {}), bleedNow, total: exam.bleed?.total ?? 0, still, dt };
}
