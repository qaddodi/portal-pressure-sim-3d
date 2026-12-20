import { stentControls, type StentCtl } from './stent-controls.ts';
import type { Params } from '../params.ts';
import { LUMEN_STEP, lumenShown, waistShown } from '../../../engine/hales/portal/stent-geom.js';
/** The rows, by the controls' ids in actions.js stentControls: each opens its controls, in this order. */
export const EDITOR_ROWS = [
  { id: 'dia', name: 'Diameter', ids: ['diameter'] },
  { id: 'end', name: 'Stenosis', ids: ['site', 'narrow'] },
  { id: 'waist', name: 'Waist', ids: ['waistD', 'waist', 'ends'] },
];
/** The captions in the open row (the lumens are in mm, the rest as the control names it). */
const CAPTION = { narrow: 'Lumen', waistD: 'Lumen', waist: 'Length', site: 'At', ends: 'Ends' };
/** Controls whose value is a share narrowed (0 open): the slider shows the lumen left, in mm. */
const LUMEN = new Set(['narrow', 'waistD']);
const R = 12;   // (the tray's corner radius, px: the card's controls' --r-inner)

/** A value as the editor shows it: the millimetres first, then the rest (a percentage) ("40% · 6.0 mm" → ["6.0 mm", "40%"]). */
export function splitValue(t: string): [string, string] {
  const i = t.indexOf(' · ');
  if (i < 0) return [t, ''];
  const a = t.slice(0, i), b = t.slice(i + 3);
  return b.endsWith('mm') && !a.endsWith('mm') ? [b, a] : [a, b];
}
const mm1 = (x: number) => (Math.round(x * 10) / 10).toFixed(1);
/** A lumen slider's narrowest end (mm): the narrowest the control allows, up to its 0.5 mm step, so every stop is on the step (a 10 mm stent's waist 2.0 to 10). */
const lumLo = (d: number, max: number) => Math.ceil(d * (1 - max) / LUMEN_STEP - 1e-9) * LUMEN_STEP;
type CtlMap = Map<string, StentCtl>;
const ctlMap = (id: string): CtlMap => new Map(stentControls(id).map((v): [string, StentCtl] => [v.id, v]));
/** A slider control's value from the params (undefined when the stent has no such control). */
const slide = (ctl: CtlMap, id: string, p: Params): number | undefined => { const c = ctl.get(id); return c?.type === 'slider' ? c.get(p) : undefined; };
/** The end a stenosis sits at (the 'End' choice's value). */
const siteOf = (ctl: CtlMap): string | undefined => { const c = ctl.get('site'); return c?.type === 'seg' ? c.get() : undefined; };
/** A row's value, from the params (the words the row and the open panel's top line both show). */
export function rowValue(rowId: string, id: string, p: Params): string {
  const ctl = ctlMap(id);
  const d = slide(ctl, 'diameter', p) ?? 10;
  if (rowId === 'dia') return `${mm1(d)} mm`;
  if (rowId === 'end') {
    const s = slide(ctl, 'narrow', p) || 0;
    if (!(s > 0.004)) return 'None';
    const at = siteOf(ctl);
    return `${at === 'proximal' ? 'Proximal' : 'Distal'} ${mm1(lumenShown(d * (1 - s)))} mm`;
  }
  const red = slide(ctl, 'waistD', p) || 0;
  if (!(red > 0.004)) return 'None';
  return `${mm1(lumenShown(d * (1 - red)))} mm × ${mm1(waistShown(slide(ctl, 'waist', p) ?? 1))} cm`;
}

/** A tile's words (option A, Mohammad 17 Nov): its number, its unit and one small line under them (8.0 mm / Whole stent, 5.0 mm / Distal, 6.0 mm / × 3.5 cm, None / Uniform). */
export function tileWords(rowId: string, id: string, p: Params): [string, string, string] {
  const ctl = ctlMap(id);
  const d = slide(ctl, 'diameter', p) ?? 10;
  if (rowId === 'dia') return [mm1(d), 'mm', 'Whole stent'];
  if (rowId === 'end') {
    const s = slide(ctl, 'narrow', p) || 0;
    if (!(s > 0.004)) return ['None', '', 'Ends clear'];
    return [mm1(lumenShown(d * (1 - s))), 'mm', siteOf(ctl) === 'proximal' ? 'Proximal' : 'Distal'];
  }
  const red = slide(ctl, 'waistD', p) || 0;
  if (!(red > 0.004)) return ['None', '', 'Uniform'];
  return [mm1(lumenShown(d * (1 - red))), 'mm', `× ${mm1(waistShown(slide(ctl, 'waist', p) ?? 1))} cm`];
}

export { LUMEN, CAPTION, lumLo, mm1 };
