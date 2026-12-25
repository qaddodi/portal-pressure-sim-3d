import { edgeById } from '../../../engine/hales/portal/topology.js';
import { GEOM_RANGE, TAPER_CM, WAIST_MAX, WAIST_STEP, endSiteOf, geomDefault, geomOf, kindOf, lumenShown, withEnd, withWaist } from '../../../engine/hales/portal/stent-geom.js';
import { currentParams, updateParams, type Params } from '../params.ts';
import { pct } from '../read.ts';
// (the `store.get().params` is the 3D app's `currentParams()`; its updateParams takes the same patch or edit and { label }.)
/** A stent's waist geometry as the engine's geomOf fills it (its `out = null` default types the result as `{}`). */
export interface StentGeom { len: number; waist: number; trans: number; red: number }
interface CtlBase { id: string; label: string; small?: boolean; dimIf?(p: Params): boolean; info?: string; hist?: string }
export interface SliderCtl extends CtlBase {
  type: 'slider'; key: string; icon: string; min: number; max: number; step: number; def: number;
  format(v: number): string; get(p: Params): number; set(p: Params, v: number): void;
}
export interface SegCtl extends CtlBase { type: 'seg'; options: [string, string][]; get(): string; set(val: string): void }
export type StentCtl = SliderCtl | SegCtl;
const STENT_CTL = new Map<string, StentCtl[]>();   // stent id → its controls (made once per stent: alloc-rare)
export function stentControls(id: string): StentCtl[] {
  let c = STENT_CTL.get(id);
  if (c) return c;
  const e = edgeById(id), kind = kindOf(e);
  if (!e || !kind) return [];   // alloc-rare: not a stent
  const k: 'tips' | 'dips' | null = id === 'TIPS' ? 'tips' : id === 'DIPS' ? 'dips' : null;
  const geo = (p: Params) => geomOf(p, id, kind) as StentGeom;   // alloc-rare: read on a control's own event or a params change, never in a frame
  const dOf = (p: Params): number => (kind === 'tips' ? p.tips.d : kind === 'dips' ? p.dips.d : p.customShunts?.[id] || 10);
  const mm = (v: number) => lumenShown(dOf(currentParams()) * (1 - v)).toFixed(1);   // (the lumen left on its 0.5 mm step)
  const waistDef = (geomDefault(kind) as StentGeom).waist;
  const noWaist = (p: Params) => !(geo(p).red > 0.004), noSten = (p: Params) => !((p.stenosis?.[id] || 0) > 0.004);
  const diameter: SliderCtl = k
    ? { type: 'slider', id: 'diameter', key: k, label: 'Diameter', icon: 'stent', min: 6, max: 12, step: 0.5, def: 8, format: (v) => `${v.toFixed(1)} mm`,   // alloc-rare: the slider's number label, made on the slider's own input event (a drag moves it at pointer rate, not a frame's work)
      get: (p) => p[k].d, set: (p, v) => { p[k].d = v; }, hist: `${id} diameter`, info: 'A smaller lumen increases friction along the stent strongly (as 1/d⁴). The flow it carries also depends on the fixed resistance of its tract, the losses at its ends and any narrowing, and how the circulation answers.' }
    : { type: 'slider', id: 'diameter', key: 'customShunts', label: 'Diameter', icon: 'stent', min: 4, max: 16, step: 0.5, def: 10, format: (v) => `${v.toFixed(1)} mm`,   // alloc-rare: the slider's number label
      get: (p) => p.customShunts?.[id] || 10, set: (p, v) => { p.customShunts = { ...(p.customShunts || {}), [id]: v }; }, hist: `${e.label} diameter` };   // alloc-rare: the slider's setter, run on its own input event
  c = [diameter,
    { type: 'slider', id: 'narrow', key: 'stenosis', label: 'Stenosis', icon: 'pinch', min: 0, max: 0.95, step: 0.01, def: 0,
      format: (v) => (v > 0 ? `${pct(v)} · ${mm(v)} mm` : 'None'),   // alloc-rare: the slider's number label, made on the slider's own input event
      get: (p) => p.stenosis[id] || 0, set: (p, v) => { if (v <= 0.004) delete p.stenosis[id]; else p.stenosis[id] = +v.toFixed(6); }, hist: `${e.label}: stenosis`,
      info: 'Stent dysfunction: a short, focal narrowing at one end (End: Proximal, the portal vein end; Distal, the hepatic vein end). Its resistance rises with (1 − s)⁻⁴ and its jet loses energy where the stent widens again.' },
    { type: 'seg', id: 'site', label: 'End', small: true, options: [['proximal', 'Proximal'], ['distal', 'Distal']], dimIf: noSten,
      get: () => endSiteOf(currentParams(), id),
      set: (val: string) => updateParams((p) => withEnd(p, id, val), { label: `${e.label} stenosis: ${val}` }) },   // alloc-rare: a tap's handler, never in a frame
    { type: 'slider', id: 'waistD', key: 'stentGeom', label: 'Waist', icon: 'pinch', min: 0, max: WAIST_MAX, step: 0.01, def: 0,
      format: (v) => (v > 0 ? `${mm(v)} mm · ${pct(v)}` : 'None'),   // alloc-rare: the slider's number label, made on the slider's own input event
      get: (p) => geo(p).red, set: (p, v) => withWaist(p, id, kind, 'red', v <= 0.004 ? 0 : +v.toFixed(6)), hist: `${e.label} waist`,
      info: 'A reduction made on purpose, always mid stent (a constrained or underdilated stent, a waist placed against encephalopathy): its diameter, shown in mm, with its own length and ends. Model values, not validated.' },
    { type: 'slider', id: 'waist', key: 'stentGeom', label: 'Waist length', icon: 'pinch', min: 0, max: GEOM_RANGE.waist[1], step: WAIST_STEP, def: waistDef, dimIf: noWaist,
      format: (v) => `${v.toFixed(1)} cm`,   // alloc-rare: the slider's number label, made on the slider's own input event
      get: (p) => geo(p).waist, set: (p, v) => withWaist(p, id, kind, 'waist', v), hist: `${e.label} waist length`,
      info: 'How long the waist is, mid stent. A longer waist adds friction along its length; a waist of no length still loses energy where its jet leaves it. The same minimum diameter can then give different pressures.' },
    { type: 'seg', id: 'ends', label: 'Ends', small: true, options: [['abrupt', 'Abrupt'], ['tapered', 'Tapered']], dimIf: noWaist,
      get: () => (geo(currentParams()).trans > 0 ? 'tapered' : 'abrupt'),
      set: (val: string) => updateParams((p) => withWaist(p, id, kind, 'trans', val === 'tapered' ? TAPER_CM : 0), { label: `${e.label} waist ends: ${val}` }) }];   // alloc-rare: a tap's handler
  STENT_CTL.set(id, c);
  return c;
}

