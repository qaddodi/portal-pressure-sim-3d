// The orders the search offers (the Change and Treat groups): each is the same verb the Treat card and the structure cards make, so it lands in History as one entry.
// A number typed in the query is the argument ("tips 8", "cirrhosis 60", "albumin 2.5", "paracentesis 4"). `commandWork` is pure on its Env (an empty env gives the table's names,
// which is how wired.ts and the parity claims read it), and a take-down is offered only for what is in place.
import { DRUGS } from '../../engine/hales/portal/scenario.js';
import { updateParams, currentParams } from '../action/params.ts';
import { SURGICAL, placeShunt, removeShunt, shuntName, orderShown, procedures, giveFluid, type Env } from './orders.ts';
import { clamp } from '../../shared/num.ts';

export type Work = (n: number | null) => void;
const NO_ENV: Env = { say() {}, done() {}, select() {}, action() {} };

const VESSELS: readonly [string, string][] = [['PV_TRUNK', 'portal vein'], ['SV_CONF', 'splenic vein'], ['SMV_CONF', 'superior mesenteric vein'], ['RHV_IVC', 'right hepatic vein'], ['IVCS_RA', 'suprahepatic ivc']];
const REMOVE: readonly [string, string][] = [['warren', 'distal splenorenal shunt (DSRS)'], ['pc-es', 'portocaval shunt'], ['mesocaval', 'mesocaval shunt'], ['rex', 'Meso-Rex bypass']];
const proc = (id: string) => procedures().find((p) => p.id === id)!;

/** The one table of what a typed number may be, in the unit the search reads it in: [lowest, highest, used when none is typed]. The words before Enter read it too (search/say.ts). */
export const RANGES: Readonly<Record<string, readonly [number, number, number]>> = {
  TIPS: [6, 12, 8], DIPS: [6, 12, 8], Cirrhosis: [0, 100, 60], 'Serum albumin': [1.5, 5, 3], 'Right-heart contractility': [15, 160, 50], 'Tricuspid regurgitation': [0, 100, 80],
  Pregnancy: [0, 40, 24], 'Splanchnic arteriolar tone': [40, 250, 60], Narrow: [0, 95, 70], Clot: [0, 100, 100], Paracentesis: [1, 10, 5],
};
/** The range a command's number falls in ("Narrow the portal vein" reads Narrow's), or null when it takes none. */
export const rangeOf = (title: string): readonly [number, number, number] | null => RANGES[title] ?? RANGES[title.split(' ')[0]!] ?? null;
/** The number a command will use: the typed one held to its range, or its own when none is typed. */
export const sized = (title: string, n: number | null): number => { const r = rangeOf(title)!; return clamp(n ?? r[2], r[0], r[1]); };

/** Every Change and Treat command, by group and title, with its work and (for a take-down) whether it is offered now. */
function table(env: Env): Map<string, { work: Work; when: (p: ReturnType<typeof currentParams>) => boolean }> {
  const t = new Map<string, { work: Work; when: (p: ReturnType<typeof currentParams>) => boolean }>();
  const add = (group: string, title: string, work: Work, when: (p: ReturnType<typeof currentParams>) => boolean = () => true) => { t.set(`${group}/${title}`, { work, when }); };
  add('Change', 'Cirrhosis', (n) => { updateParams((p) => { p.cirrhosis = sized('Cirrhosis', n) / 100; return p; }, { label: 'Cirrhosis' }); });
  add('Treat', 'TIPS', (n) => { updateParams({ tips: { on: true, d: sized('TIPS', n) } }, { label: 'TIPS' }); });
  add('Treat', 'Remove TIPS', () => { updateParams({ tips: { on: false } }, { label: 'Remove TIPS' }); }, (P) => !!P?.tips?.on);
  add('Treat', 'DIPS', (n) => { updateParams({ dips: { on: true, d: sized('DIPS', n) } }, { label: 'DIPS' }); });
  add('Treat', 'Remove DIPS', () => { updateParams({ dips: { on: false } }, { label: 'Remove DIPS' }); }, (P) => !!P?.dips?.on);
  add('Change', 'Serum albumin', (n) => { updateParams({ albumin: sized('Serum albumin', n) }, { label: 'Serum albumin' }); });
  add('Change', 'Right-heart contractility', (n) => { updateParams({ contractility: sized('Right-heart contractility', n) / 100 }, { label: 'Contractility' }); });
  add('Change', 'Tricuspid regurgitation', (n) => { updateParams({ tr: sized('Tricuspid regurgitation', n) / 100 }, { label: 'TR' }); });
  add('Change', 'Pregnancy', (n) => { updateParams({ gestation: Math.round(sized('Pregnancy', n)) }, { label: 'Pregnancy' }); });
  add('Change', 'Splanchnic arteriolar tone', (n) => { updateParams({ splanchnicTone: sized('Splanchnic arteriolar tone', n) / 100 }, { label: 'Splanchnic tone' }); });
  for (const [id, name] of VESSELS) {
    add('Change', `Narrow the ${name}`, (n) => {
      updateParams((p) => { const v = sized('Narrow', n) / 100; if (v <= 0) delete p.stenosis[id]; else p.stenosis[id] = v; return p; }, { label: `${name} stenosis` });
    });
    add('Change', `Clot the ${name}`, (n) => {
      updateParams((p) => { const v = sized('Clot', n) / 100; if (v <= 0) delete p.thrombus[id]; else p.thrombus[id] = v; return p; }, { label: `${name} thrombus` });
    });
  }
  for (const k of Object.keys(DRUGS) as (keyof typeof DRUGS)[]) add('Treat', DRUGS[k].label, () => { updateParams((p) => { p.drugs[k] = !p.drugs[k]; return p; }, { label: DRUGS[k].label }); });
  add('Treat', 'Diuretics', () => { updateParams((p) => { p.diuretics = !p.diuretics; return p; }, { label: 'Diuretics' }); });
  add('Treat', 'Anticoagulation', () => { updateParams((p) => { p.anticoag = !p.anticoag; return p; }, { label: 'Anticoagulation' }); });
  add('Treat', proc('band').label, () => { proc('band').run(env); });
  add('Treat', 'Paracentesis', (n) => { env.action({ kind: 'paracentesis', mL: sized('Paracentesis', n) * 1000, albumin: true }); });
  add('Treat', '1 L crystalloid', () => { giveFluid(env, 'crystalloid'); });
  add('Treat', '1 unit PRBC', () => { giveFluid(env, 'prbc'); });
  add('Treat', 'BRTO', () => { updateParams((p) => { p.occluded.C5 = true; return p; }, { label: 'BRTO' }); });
  // (2 Dec 2026: the other two ways to close the gastrorenal shunt, the same orders as Treat's tiles, so each lands in History under its own name)
  add('Treat', 'PARTO', () => { proc('parto').run(env); });
  add('Treat', 'CARTO', () => { proc('carto').run(env); });
  // (The tamponade tube: the gastric balloon first, drawn up against the cardia; the esophageal balloon second, on a tube whose gastric balloon is up.)
  add('Treat', 'Gastric balloon', () => { updateParams((p) => { p.balloonGas = !p.balloonGas; if (!p.balloonGas) p.balloonEso = false; return p; }, { label: 'Gastric balloon' }); });
  add('Treat', 'Esophageal balloon', () => { updateParams((p) => { p.balloonEso = !p.balloonEso; if (p.balloonEso) p.balloonGas = true; return p; }, { label: 'Esophageal balloon' }); });
  for (const id of ['ldlt', 'spleen3', 'hemi']) add('Treat', proc(id).label, () => { proc(id).run(env); }, () => orderShown(id));
  for (const s of SURGICAL) add('Treat', shuntName(s), () => { placeShunt(env, s.id); });
  for (const [id, name] of REMOVE) {
    const s = SURGICAL.find((x) => x.id === id)!;
    add('Treat', `Remove ${name}`, () => { removeShunt(env, id); }, (P) => (s.key === 'portocaval' ? !!P?.portocaval : s.on(P)));
  }
  return t;
}
const NAMES = table(NO_ENV);

/** The work behind a command of the Change or Treat group, or null when it is not one of the orders. */
export function commandWork(env: Env, group: string, title: string): Work | null { return table(env).get(`${group}/${title}`)?.work ?? null; }
/** Whether the search offers a command now (a take-down only for what is in place). */
export function commandOffered(group: string, title: string): boolean { const c = NAMES.get(`${group}/${title}`); return !c || c.when(currentParams()); }  // (the take-downs read `P?.`, so no patient offers none of them)
/** Whether a command of the Change or Treat group does its work here (for the parity claims). */
export const isOrderCommand = (group: string, title: string): boolean => NAMES.has(`${group}/${title}`);
