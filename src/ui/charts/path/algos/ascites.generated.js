// Copied from the 2D app's src/ui/path-algos/ascites.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// @ts-nocheck
// Recurrent or refractory ascites: Baveno VIII 6.3 to 6.11 (hydrothorax 6.7, age ≥70 years 6.8). TIPS first; if it is not possible or not
// enough, long-term albumin, a transplant discussion, and a home drainage device for a patient who is no transplant candidate.
// Patient { tips, lt }. The figure-less algorithm: the foot says nothing.
import { inheritTone } from './helpers.generated.js';

const tree = inheritTone({
  id: 'root', t: 'Recurrent or refractory ascites', r: 'Consider TIPS', s: 'Discuss TIPS and transplant together. Check renal function first (eGFR, CKD stage).', stmt: '6.3, 6.4, 6.9', tone: 'n', kids: [
    { id: 'tips', t: 'TIPS possible', r: 'TIPS, dilated only as needed', s: 'Smallest diameter that gives a response. Dilate stepwise if ascites does not improve.', stmt: '6.5, 6.6', tone: 'ok', sh: 'TIPS' },
    { id: 'nt', t: 'TIPS not possible, or not enough', r: 'Consider long-term albumin', stmt: '6.10', tone: 'warn', sh: 'No TIPS', kids: [
      { id: 'lt', t: 'Transplant candidate', r: 'Transplant discussion', s: 'Albumin until then.', stmt: '6.4', tone: 'ok', sh: 'Transplant' },
      { id: 'drain', t: 'Not a transplant candidate', r: 'Home drainage device', s: 'Tunneled peritoneal catheter or low-flow pump, instead of repeated large-volume paracentesis.', stmt: '6.11', tone: 'bad', sh: 'Drain' },
    ] },
  ],
}, 'n');

const DEFAULT = { tips: true, lt: true };
// Live from the model (the gallery card, `patient.model`; owner 1 Dec 2026, Fable rec 37): the path starts at RECURRENT OR REFRACTORY ascites (6.3), so the model's ascites lights it only when
// first-line care has not held it. By the model's grade: none (under the tap's 150 mL) lights nothing; grade 1 (ultrasound only) needs no specific treatment; grade 2 or 3 with the model's
// diuretics off is first-line care (sodium restriction, diuretics, large-volume paracentesis for grade 3); with them on and the fluid falling or steady it is responding; with them on and the
// fluid still building (over 20 mL a day) it reads as recurrent or refractory and lights the path: no TIPS in the model lights TIPS (6.3, 6.5), a TIPS already in place lights "TIPS not
// enough" (6.10). The model has ONE diuretic switch and no doses, so it cannot tell refractory ascites (maximum doses failed, International Ascites Club) from ascites that needs a higher dose,
// and it has no transplant list: both are said in the card's words. A slide's own patient never carries `model`, so a slide's card is unchanged.
const FLUID_MIN_ML = 150;

export default {
  id: 'ascites',
  label: 'Recurrent or refractory ascites',
  kind: 'tree',
  source: 'Baveno VIII',
  cite: '',
  tree,
  mapWords: { tips: ['TIPS'], nt: ['No TIPS'], lt: ['Transplant'], drain: ['Home', 'drain'] },
  lit(p) {
    const L = new Set(['root']);
    if (p?.state && p.state !== 'open') { L.add(p.state); return L; }
    if (p?.tips !== false) L.add('tips');
    else { L.add('nt'); L.add(p?.lt === false ? 'drain' : 'lt'); }
    return L;
  },
  outcomes: ['tips', 'lt', 'drain', 'none', 'g1', 'first', 'resp'],
  outcomeOf: (L) => ['none', 'g1', 'first', 'resp', 'tips', 'lt', 'drain'].find((k) => L.has(k)) || null,
  reading(key, p) {
    const live = p?.live === true;
    const cant = live ? ' The model has one diuretic switch and no doses, so it cannot tell refractory ascites from ascites that needs a higher dose: this reads as refractory if maximum diuretic doses have failed.' : '';
    const cand = live ? ' The model has no transplant list: a candidate is assumed.' : '';
    if (key === 'g1') return { head: 'Grade 1: no specific treatment', tone: 'n', stmt: '6.3', why: 'The fluid shows on ultrasound only.', next: 'This path starts at recurrent or refractory ascites.' };
    if (key === 'first') return { head: 'First line: sodium restriction and diuretics', tone: 'n', stmt: '6.3', why: `Grade ${p.g} ascites, with the model's diuretics off. This is not yet recurrent or refractory ascites.`, next: 'Sodium restriction, spironolactone with furosemide, and large-volume paracentesis with albumin for grade 3. TIPS is for ascites that recurs or does not respond.' };
    if (key === 'resp') return { head: 'Responding to diuretics', tone: 'ok', stmt: '6.3', why: `Grade ${p.g} ascites, on diuretics, and the fluid is not building.`, next: 'Carry on. This path starts if the ascites recurs or stops responding.' };
    if (key === 'none') return { head: 'No ascites in the model', tone: 'n', stmt: '6.3', why: 'There is no free fluid to tap, so this path does not start.', next: 'It starts at recurrent or refractory ascites: raise the ascites and the path lights.' };
    if (key === 'tips') return { head: 'TIPS', tone: 'ok', stmt: '6.3, 6.5', why: 'Recurrent or refractory ascites, and TIPS is possible.' + cant, next: 'Dilate the stent only as far as gives an adequate response, stepwise if ascites does not improve. Discuss transplant at the same time.' };
    if (key === 'lt') return { head: 'Transplant discussion', tone: 'ok', stmt: '6.4, 6.10', why: (live ? 'A TIPS is in place and the ascites is still building: it did not help.' : 'TIPS is not possible or did not help, and the patient is a transplant candidate.') + cant + cand, next: 'Meanwhile, long-term albumin may improve ascites control and reduce ascites-related complications.' };
    return { head: 'Home drainage device', tone: 'bad', stmt: '6.11, 6.10', why: 'TIPS is contraindicated or did not work, and the patient is not a transplant candidate.', next: 'A tunneled peritoneal catheter or a low-flow pump, instead of repeated large-volume paracentesis. Long-term albumin may be considered.' };
  },
  chips(p) {
    if (p?.state === 'none') return ['No ascites'];
    if (p?.state) return [`Grade ${p.g} ascites, ${p.litres} L`, p.diur ? 'Diuretics on' : 'Diuretics off', p.stent ? 'TIPS in place' : 'No TIPS'];
    const noTips = p?.tips === false;
    return ['Refractory ascites', noTips ? 'No TIPS' : 'TIPS possible', noTips && (p?.lt === false ? 'Not a transplant candidate' : 'Transplant candidate')].filter(Boolean);
  },
  patientFor(tool, fp) {
    const b = { ...DEFAULT, ...(tool?.patient || {}) };
    if (b.model) {
      const v = fp && Number.isFinite(fp.asc) ? fp.asc : 0, g = b.grade >= 1 ? Math.min(3, b.grade | 0) : v > FLUID_MIN_ML ? 2 : 0, stent = !!(fp && Number.isFinite(fp.tipsFlow));
      const state = v <= FLUID_MIN_ML || g === 0 ? 'none' : g === 1 ? 'g1' : !b.diur ? 'first' : !(b.rate > 20) ? 'resp' : 'open';
      return { state, g, diur: !!b.diur, stent, tips: !stent, lt: true, litres: +(v / 1000).toFixed(1), live: true };
    }
    return { tips: b.tips !== false, lt: b.lt !== false };
  },
  worst: { state: 'open', g: 3, diur: true, stent: true, tips: false, lt: true, litres: 99.9, live: true },
  notes: 'In recurrent or refractory ascites TIPS should be considered (6.3, strong), and TIPS and liver transplant discussed together (6.4). Renal function is assessed first and chronic kidney disease staged by eGFR (6.9). To limit overshunting (hepatic encephalopathy, heart failure) the stent may be dilated only to the smallest diameter that gives an adequate response (6.5, weak), and dilated stepwise when ascites does not improve (6.6). TIPS is also advised for refractory hepatic hydrothorax (6.7), and may be considered case by case in selected adults aged ≥70 (6.8). If the patient is not a TIPS candidate, long-term albumin may be considered (6.10, weak). If TIPS is contraindicated or inadequate and the patient is not a transplant candidate, a home drainage device (tunneled peritoneal catheter or low-flow pump) may replace repeated large-volume paracentesis (6.11, weak). The branches for encephalopathy, HRS-AKI and SBP (6.12 to 6.22) are separate algorithms.',
};
