// @ts-check

// Can carvedilol be stopped once the cause is treated? (Written for recompensated patients; `never` marks one who never decompensated,
// where CSPH can be shown to have resolved but stopping is not established: his 23 Dec ruling.)
// Baveno VIII 7.15 to 7.19. Stop only if CSPH resolution is confirmed: HVPG <10 mmHg off
// carvedilol (7.16), or by stiffness: LSM <10 kPa, or LSM <15 with SSM <25 kPa (7.19). LSM >25 kPa may rule CSPH in. Varices and collaterals
// can stay after CSPH resolves, so they prove nothing (7.17).
// Patient { hv: 'none' | 'low' | 'high' (HVPG off carvedilol: not measured, <10, ≥10 mmHg), lsm, ssm } in kPa.
// Changed from the mock: an HVPG measured ≥10 mmHg off carvedilol is direct proof that CSPH persists, so it keeps carvedilol whatever the stiffness says.
import { act, inheritTone, NONE } from './helpers.generated.js';
/** @import { StopCarvPatient, Fp, Shown, Tool } from '../types.d.ts' */

const tree = inheritTone({
  id: 'root', t: 'Cause treated, on carvedilol', r: 'Stop only if CSPH has resolved', s: 'Varices and collaterals can persist after CSPH resolves, so they do not show it persists.', stmt: '7.17, 7.18', tone: 'n', kids: [
    { id: 'res', t: 'Resolution shown', r: 'CSPH has resolved', s: 'HVPG <10 mmHg off carvedilol, or LSM <10 kPa, or LSM <15 with SSM <25 kPa.', stmt: '7.16, 7.19', tone: 'ok', sh: 'Resolved', kids: [act('stop', 'Carvedilol may be stopped', { stmt: '7.18' })] },
    { id: 'open', t: 'Resolution not shown', r: 'CSPH not ruled out', s: 'LSM >25 kPa may rule it in.', stmt: '7.19c', tone: 'warn', sh: 'Not shown', kids: [act('keep', 'Keep carvedilol')] },
  ],
}, 'n');

const DEFAULT = { hv: 'none', lsm: 8, ssm: 20 };
const resolved = (/** @type {Partial<StopCarvPatient>} */ p) => p.hv !== 'high' && (p.hv === 'low' || /** @type {number} */ (p.lsm) < 10
  || (/** @type {number} */ (p.lsm) < 15 && /** @type {number} */ (p.ssm) < 25));

export default {
  id: 'stopcarv',
  label: 'Stopping carvedilol once the cause is treated',
  kind: 'tree',
  source: 'Baveno VIII',
  cite: '',
  tree,
  mapWords: { res: ['Resolved'], open: ['Not', 'shown'], stop: ['Stop'], keep: ['Keep'] },
  lit(/** @type {StopCarvPatient} */ p) {
    const L = new Set(['root']);
    // (stiffness is the only test here when no HVPG was measured off carvedilol; in a congested or a vascular liver it says nothing of CSPH, charts/stiff/context.ts, rec 71)
    if (p?.ctx && p.hv === 'none') { L.add('ctx'); return L; }
    if (resolved(p || {})) { L.add('res'); L.add(p?.never ? 'ctx' : 'stop'); } else { L.add('open'); L.add('keep'); }
    return L;
  },
  outcomes: ['stop', 'keep', 'ctx'],
  outcomeOf: (/** @type {Set<string>} */ L) => (L.has('ctx') ? 'ctx' : L.has('stop') ? 'stop' : L.has('keep') ? 'keep' : null),
  reading(/** @type {string} */ key, /** @type {StopCarvPatient} */ p) {
    if (key === 'ctx' && p.never) {
      return { head: 'Stopping not established', tone: 'warn', stmt: '7.18',
        why: 'CSPH has resolved, but he never decompensated.', next: 'Baveno VIII considers stopping carvedilol in recompensated patients.' };
    }
    if (key === 'ctx') return { head: p.ctxHead || 'CSPH rules do not apply', tone: 'warn', stmt: '7.19', why: p.ctx === 'vascular' ? `LSM ${p.lsm} kPa: no sinusoidal fibrosis here, so stiffness does not show that CSPH resolved.` : `LSM ${p.lsm} kPa reflects congestion, not fibrosis.`, next: 'Stiffness cannot show that CSPH resolved here: keep carvedilol, or measure HVPG off it.' };
    if (key === 'stop') return { head: 'Carvedilol may be stopped', tone: 'ok', stmt: '7.18', why: p.hv === 'low' ? 'HVPG is <10 mmHg off carvedilol, which confirms that CSPH has resolved.' : p.lsm < 10 ? `LSM ${p.lsm} kPa is <10, which may rule CSPH out.` : `LSM ${p.lsm} kPa is <15 and SSM ${p.ssm} kPa is <25, which may rule CSPH out.`, next: 'Persistent varices or collaterals do not mean CSPH persists.' };
    return { head: 'Keep carvedilol', tone: 'warn', stmt: '7.19', why: p.hv === 'high' ? 'HVPG is ≥10 mmHg off carvedilol, so CSPH persists.' : p.lsm > 25 ? `LSM ${p.lsm} kPa is >25, which may rule CSPH in.` : 'No test has shown that CSPH resolved.', next: 'Measure HVPG off carvedilol if the decision depends on it, or repeat LSM and SSM later.' };
  },
  chips: (/** @type {StopCarvPatient} */ p, tiled = NONE) =>
    [p.hv === 'low' ? 'HVPG <10 off carvedilol' : p.hv === 'high' ? 'HVPG ≥10 off carvedilol' : 'HVPG not measured',
      !tiled.has('lsm') && `LSM ${p.lsm} kPa`, !tiled.has('ssm') && `SSM ${p.ssm} kPa`].filter(Boolean),
  patientFor(/** @type {Tool<StopCarvPatient>} */ tool, /** @type {Fp | null | undefined} */ fp, /** @type {Shown} */ shown = (k, v) => v) {
    const b = { ...DEFAULT, ...(tool?.patient || {}) };
    const live = (/** @type {string} */ k, /** @type {number} */ v) => (fp && Number.isFinite(fp[k]) ? shown(k, /** @type {number} */ (fp[k])) : v);
    const hv = ['none', 'low', 'high'].includes(b.hv) ? b.hv : 'none';
    const p = { hv, lsm: live('lsm', b.lsm), ssm: live('ssm', b.ssm) };
    return b.never ? { ...p, never: true } : p;
  },
  live: true,   // (its patient takes the live model's readings: the card keeps room for every outcome's reading)
  worst: { hv: 'high', lsm: 99.9, ssm: 99.9 },
  notes: 'Carvedilol (or another nonselective beta-blocker) in a recompensated patient may be stopped only if resolution of clinically significant portal hypertension can be confirmed (7.18, weak). CSPH may resolve over time after recompensation (7.15). Resolution is confirmed by an HVPG <10 mmHg measured off carvedilol (7.16). Portosystemic collaterals and varices may persist after CSPH has resolved, so they are not reliable signs that it persists, and the risk of bleeding from them seems low (7.17). Without an HVPG, stiffness may be used (7.19): LSM <10 kPa may rule CSPH out, LSM <15 kPa with SSM <25 kPa may rule it out, and LSM >25 kPa may rule it in. Where none of these shows resolution, carvedilol is kept. An HVPG of ≥10 mmHg off carvedilol shows that CSPH persists.',
};
