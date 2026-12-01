// Copied from the 2D app's src/ui/path-algos/holdcarv.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
// Hold or restart carvedilol in decompensation: Baveno VIII 4.6 and 4.7. Reduce the dose or stop it for persistently low pressure
// (systolic <90 or mean <65 mmHg) and/or HRS-AKI; restart and re-titrate once the HRS-AKI has resolved and/or the pressure has recovered.
// Patient { held, sbp, hrs, map? }: a slide that types sbp or map is judged on what it types (a story the model's patient does not show); one that
// types neither reads the model's own blood pressure (engine.js bpNow), so a bleed or a drug moves the path.
import { MAP_BETA_CUT, SBP_BETA_CUT } from '../../../../engine/hales/portal/kidney-cuts.js';
import { inheritTone, NONE } from './helpers.generated.js';

const tree = inheritTone({
  id: 'root', t: 'Decompensated cirrhosis, carvedilol', r: 'Monitor BP and renal function', stmt: '4.6, 4.7', tone: 'n', kids: [
    { id: 'low', t: 'SBP <90 or MAP <65 mmHg, and/or HRS-AKI', r: 'Reduce the dose or stop', s: 'If already stopped, keep it off.', stmt: '4.6', tone: 'bad', sh: 'Reduce or stop' },
    { id: 'okk', t: 'BP adequate, no HRS-AKI', r: 'Continue', tone: 'ok', sh: 'Continue' },
    { id: 'back', t: 'HRS-AKI resolved and BP recovered', r: 'Restart and re-titrate', stmt: '4.7', tone: 'ok', sh: 'Restart' },
  ],
}, 'n');

const DEFAULT = { held: false, sbp: 84, hrs: true };
const lowSbp = (p) => p.sbp < SBP_BETA_CUT;
const lowMap = (p) => Number.isFinite(p.map) && p.map < MAP_BETA_CUT;
const bad = (p) => lowSbp(p) || lowMap(p) || !!p.hrs;

export default {
  id: 'holdcarv',
  label: 'Hold or restart carvedilol',
  kind: 'tree',
  source: 'Baveno VIII',
  cite: '',
  tree,
  mapWords: { low: ['Reduce', 'or stop'], okk: ['Continue'], back: ['Restart'] },
  lit(p) {
    const q = p || {};
    const L = new Set(['root']);
    if (q.state === 'off') { L.add('off'); return L; }
    if (bad(q)) L.add('low'); else L.add(q.held ? 'back' : 'okk');
    return L;
  },
  outcomes: ['low', 'okk', 'back', 'off'],
  outcomeOf: (L) => ['off', 'low', 'okk', 'back'].find((k) => L.has(k)) || null,
  reading(key, p) {
    if (key === 'off') return { head: 'Not on carvedilol', tone: 'n', stmt: '4.6', why: 'The model is not on carvedilol.', next: 'This path starts when a patient on it decompensates.' };
    if (key === 'low') {
      const why = [lowSbp(p) && `SBP ${p.sbp} mmHg is <90`, lowMap(p) && `MAP ${p.map} mmHg is <65`, p.hrs && 'there is HRS-AKI'].filter(Boolean).join(' and ');
      return { head: p.held ? 'Stay off carvedilol' : 'Reduce or stop carvedilol', tone: 'bad', stmt: '4.6', why: `${why.charAt(0).toUpperCase()}${why.slice(1)}.`, next: 'Restart when the HRS-AKI has resolved and the BP has recovered.' };
    }
    // (Said from the patient on the card: a case with no HRS-AKI has none to have "resolved", and the card must not say it had. 16 Nov 2026.)
    if (key === 'back') return { head: 'Restart and re-titrate', tone: 'ok', stmt: '4.7', why: `The BP has recovered (SBP ${p.sbp} mmHg${Number.isFinite(p.map) ? `, MAP ${p.map} mmHg` : ''}) and there is no HRS-AKI.`, next: 'Re-titrate to the dose the patient tolerates.' };
    return { head: 'Continue carvedilol', tone: 'ok', stmt: '4.6', why: `SBP ${p.sbp} mmHg is ≥90${Number.isFinite(p.map) ? `, MAP ${p.map} mmHg is ≥65` : ''} and there is no HRS-AKI.`, next: 'Monitor BP and renal function at every visit.' };
  },
  chips: (p, tiled = NONE) => p.state === 'off' ? ['Not on carvedilol'] : [p.held ? 'Carvedilol held' : 'On carvedilol', !tiled.has('sbp') && `SBP ${p.sbp}`, Number.isFinite(p.map) && !tiled.has('map') && `MAP ${p.map}`, p.hrs ? 'HRS-AKI' : 'No HRS-AKI'].filter(Boolean),
  patientFor(tool, fp, shown = (k, v) => v) {
    const t = tool?.patient || {}, b = { ...DEFAULT, ...t };
    // (the gallery card: `patient.model`; the model off carvedilol is not on this path, owner 1 Dec 2026, Fable rec 66. A slide's patient never carries `model`.)
    if (b.model && !b.carv) return { state: 'off', held: false, sbp: DEFAULT.sbp, hrs: false };
    const typed = Number.isFinite(t.sbp) || Number.isFinite(t.map), live = !typed && fp && Number.isFinite(fp.sbp) && Number.isFinite(fp.map);
    // (the model has no creatinine and so no HRS-AKI: its patient has none, never the slide default's. Before, the gallery card took DEFAULT.hrs and said "there is HRS-AKI" for every
    // patient on carvedilol, 1 Dec 2026)
    const p = { held: !!b.held, sbp: live ? Math.round(shown('sbp', fp.sbp)) : Number.isFinite(b.sbp) ? b.sbp : DEFAULT.sbp, hrs: b.model ? false : !!b.hrs };
    if (live) p.map = Math.round(shown('map', fp.map));
    else if (Number.isFinite(b.map)) p.map = b.map;
    return p;
  },
  live: true,   // (its patient takes the live model's readings: the card keeps room for every outcome's reading)
  worst: { held: true, sbp: 140, hrs: false, map: 100 },
  notes: 'In decompensated cirrhosis carvedilol (or another nonselective beta-blocker) should be dose-reduced or stopped when the blood pressure stays low (systolic <90 mmHg or mean <65 mmHg) and/or there is HRS-AKI (4.6, strong). It should be restarted and re-titrated once the HRS-AKI has resolved and/or the blood pressure has recovered (4.7, strong). A patient in whom carvedilol is already held and who still has either problem stays off it; one in whom it is held and who has recovered on both counts restarts it.',
};
