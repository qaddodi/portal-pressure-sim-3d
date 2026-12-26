// What the Endoscopy readings print for a frame, and a slide's options for the scope (instruments.js createEndoscopy update() and configure()). Pure: the pane renders it and the test reads it.
import { fmt } from '../kit/num.js';
import { airRatio } from '../kit/endo-size.js';
import { endoscopyLabel } from '../kit/instrument-aria.js';
import { ENDO_WORDS as W } from '../kit/endo-words.js';
import { scopeExam } from './exam.ts';
import type { VarixPin } from '../slide/pin.ts';
import { bandsPlaced } from '../../action/bands-on.ts';

type Any = any;

/** A slide's options for the scope (configure): the air's pressure in the lumen (mmHg; the varix is drawn and measured at that pressure; the grade, inner pressure and model are untouched),
 *  red (true or false: the red wale marks shown or hidden whatever the wall stress; absent: the model's rule) and readings (three more rows: the pressure in the varix, in the lumen and across the wall). */
export interface EndoOpt { air: number; red: boolean | null; readings: boolean }
export const scopeOptions = (t?: Record<string, unknown> | null): EndoOpt => ({
  air: Math.min(20, Math.max(0, +(t?.air as number) || 0)), red: typeof t?.red === 'boolean' ? t.red : null, readings: !!t?.readings,
});
const NO_OPT: EndoOpt = { air: 0, red: null, readings: false };

/** The scope card's two words, the grade (left) and the red wale marks (right), on a slide's card. Each names what it is about, never a bare "None" (external card
 *  review #9, 1 Dec 2026): no varices at all, varices banded flat under the cut-off (present, grade None: the bands are still on the wall), or no red wale marks on what is there. */
export function cornerWords(rd: { present: boolean; grade: string; redOn: boolean }): [string, string] {
  if (rd.grade === '—') return ['—', '—'];   // (no model frame yet: both wait alike)
  const left = rd.grade === 'None' ? (rd.present ? W.corner.banded : W.corner.noVarices) : rd.grade;
  return [left, rd.redOn ? W.red.word : W.corner.noRed];
}

/** What the readings print for a frame (one place: the pane renders it and the test reads it). */
export function readingsOf(f: Any, opt: EndoOpt = NO_OPT, pin: VarixPin | null = null) {
  return examReadings(scopeExam(f, pin), opt, pin);
}

export function examReadings(exam: ReturnType<typeof scopeExam>, opt: EndoOpt, pin: VarixPin | null) {
  const vx = exam?.varix;
  if (!vx && !pin) return null;
  const nb = bandsPlaced(exam?.bands), present = !!vx?.present;
  const grade = vx?.grade.label ?? '—';
  const rest = pin?.d ?? vx?.d;
  // (no varix, no size: the card never says "No varices" over a diameter, audit 25 Dec)
  const absent = !!vx && !present && !pin;
  const diam = rest == null || absent ? '—' : `${fmt(rest * (airRatio(vx?.air, opt.air) as number), 1)} mm`;
  const red = !vx ? '—' : !present ? W.red.none : (opt.red ?? vx.redWale) ? `${W.red.word}${W.red.more}` : W.red.none;
  const redOn = !!vx && red !== W.red.none;
  const inV = pin && Number.isFinite(pin.ptm) ? pin.ptm : vx?.ptm;
  const pressure = (v?: number) => Number.isFinite(v) ? `${fmt(v, 1)} mmHg` : '—';
  const label = vx ? endoscopyLabel({ present, grade: grade === 'None' && present ? 'banded' : grade, diam, red: redOn, bands: nb }) : W.viewAria;
  return {
    present, grade, sev: grade === 'Small' ? 'caution' : grade === 'None' || !vx ? 'ok' : 'danger', diam,
    wall: vx && !absent ? `${fmt(vx.w, 1)} mm` : '—', red, redOn, bands: nb, label,
    pressures: [pressure(inV), pressure(opt.air), pressure(inV == null ? undefined : inV - opt.air)],
  };
}
