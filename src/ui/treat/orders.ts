// The Treat card's orders, as chart.js and surgical-shunts.js make them: what each one changes in the patient's settings, what says it is in place, what it
// says to the learner (a toast, from the words: treat.generated.ts), and where it takes the figure. Pure on the params and on an injected Env, so a test runs it
// without a screen. The model is the engine's: an order only edits the params (or sends the engine one of its actions: a fluid, a band).
import { DRUGS } from '../../engine/hales/portal/scenario.js';
import { TREAT_WORDS } from './treat.generated.ts';
import { TOAST_WORDS } from './toast-words.ts';
import { updateParams, currentParams, type Params } from '../action/params.ts';
import type { Sel } from '../action/selection.ts';
import { GRAFT_ML, HEMI_MM, isGraft, transplant } from '../graft/transplant.ts';
import { graftShown } from '../graft/shown.ts';
import { takeGraftOut } from '../graft/own-liver.ts';
import { PROCEDURES, occludedHow, occlusionOf } from '../../scene/procedures/kit/procedure-names.js';

export interface Env {
  /** why an order did nothing (shown) */
  say(text: string): void;
  /** what an order did (spoken for a screen reader, never shown: the figure shows it) */
  done(text: string): void;
  select(sel: Sel | null): void;
  /** the engine's own actions: { kind: 'infuse', fluid } · { kind: 'band' } · { kind: 'paracentesis', mL, albumin } */
  action(a: { kind: string; [k: string]: unknown }): void;
}

const W = TREAT_WORDS;
export const DRUG_IDS = Object.keys(DRUGS) as (keyof Params['drugs'])[];
export type TabId = 'drugs' | 'fluids' | 'procs';
export const TABS = W.lines.tabs as readonly (readonly [TabId, string])[];

// ── drugs and the two standing orders ──
export const drugChips = (): { id: string; label: string; note: string; get: (p: Params) => boolean; set: (p: Params, v: boolean) => void }[] => [
  ...W.drugs.map((d) => ({ id: d.id, label: d.label, note: d.note, get: (p: Params) => !!p.drugs[d.id], set: (p: Params, v: boolean) => { p.drugs[d.id] = v; } })),
  { id: 'anticoag', label: W.lines.anticoag[0], note: W.lines.anticoag[1], get: (p: Params) => !!p.anticoag, set: (p: Params, v: boolean) => { p.anticoag = v; } },
  { id: 'diuretics', label: W.lines.diuretics[0], note: W.lines.diuretics[1], get: (p: Params) => !!p.diuretics, set: (p: Params, v: boolean) => { p.diuretics = v; } },
];
/** Press a drug or a standing order: it flips, and lands in History under its name. */
export function pressChip(id: string): void {
  const chip = drugChips().find((c) => c.id === id);
  if (!chip) return;
  updateParams((pp) => { chip.set(pp, !chip.get(pp)); return pp; }, { label: chip.label });
}

// ── fluids: given at once (the engine's own action) ──
export const fluids = (): readonly { id: string; label: string; sub: string }[] => W.lines.fluids.map(([id, label, sub]) => ({ id, label, sub }));
export const giveFluid = (env: Env, id: string): void => env.action({ kind: 'infuse', fluid: id });

// ── the surgical shunts (surgical-shunts.js; the Meso-Rex checks are proc-anim.js GRAFTS.rex) ──
const occludedAt = (p: Params, id: string): number => 1 - (1 - (p.stenosis?.[id] || 0)) * (1 - (p.thrombus?.[id] || 0));
export interface Shunt { id: string; key: string; edge: string; label: string; the: string; short: string | null; sub: string; kw: string; done: string; proc: string | null;
  on(p: Params): boolean; apply(p: Params): Params; remove(p: Params): Params; blocked(p: Params): string }
const BEHAVIOUR: Record<string, Pick<Shunt, 'on' | 'apply' | 'remove' | 'blocked'>> = {
  warren: { on: (p) => !!p.dsrs, apply: (p) => { p.dsrs = true; return p; }, remove: (p) => { p.dsrs = false; return p; }, blocked: () => '' },
  'pc-es': { on: (p) => !!p.portocaval && !p.portocavalSide, apply: (p) => { p.portocaval = true; p.portocavalSide = false; return p; }, remove: (p) => { p.portocaval = false; p.portocavalSide = false; return p; }, blocked: () => '' },
  'pc-ss': { on: (p) => !!p.portocaval && !!p.portocavalSide, apply: (p) => { p.portocaval = true; p.portocavalSide = true; return p; }, remove: (p) => { p.portocaval = false; p.portocavalSide = false; return p; }, blocked: () => '' },
  mesocaval: { on: (p) => !!p.mesocaval, apply: (p) => { p.mesocaval = true; return p; }, remove: (p) => { p.mesocaval = false; return p; }, blocked: () => '' },
  rex: { on: (p) => !!p.rex, apply: (p) => { p.rex = true; return p; }, remove: (p) => { p.rex = false; return p; },
    blocked: (p) => (p.rex ? W.lines.rex.had : occludedAt(p, 'PV_TRUNK') < 0.8 ? W.lines.rex.patent : occludedAt(p, 'PVH_L') >= 0.8 ? W.lines.rex.leftClot : '') },
};
export const SURGICAL: readonly Shunt[] = W.surgical.map((s) => ({ ...s, ...BEHAVIOUR[s.id] }));
export const shuntName = (s: Shunt): string => s.short || s.label;
const shuntById = (id: string) => SURGICAL.find((s) => s.id === id)!;

/** Place a surgical shunt and show its vessel (a shunt already there, or one that cannot be made here, says why instead). */
export function placeShunt(env: Env, id: string): boolean {
  const s = shuntById(id), p = currentParams();
  if (s.on(p)) { env.select({ type: 'edge', id: s.edge }); env.say(`The ${s.the} is already in place.`); return false; }
  const why = s.blocked(p);
  if (why) { env.say(why); return false; }
  updateParams((q) => s.apply(q), { label: shuntName(s) });
  env.select({ type: 'edge', id: s.edge });
  env.done(s.done);
  return true;
}
/** Take a surgical shunt down ("Remove portocaval shunt" takes down either kind; the others only themselves). */
export function removeShunt(env: Env, id: string): boolean {
  const s = shuntById(id), p = currentParams();
  if (!(s.key === 'portocaval' ? p.portocaval : s.on(p))) { env.say(`There is no ${s.key === 'portocaval' ? 'portocaval shunt' : s.the} to take down.`); return false; }
  updateParams((q) => s.remove(q), { label: `Remove ${shuntName(s)}` });
  env.select(null);
  return true;
}

/** The three ways the gastrorenal shunt (C5) is closed before the varix is filled (Thiruvengadam & Sedarat 2021; Cho 2025; Yamamoto 2020, in the speaker notes of the gastric varices talk). */
type ShuntWay = 'brto' | 'parto' | 'carto';
const SHUNT_CLOSURE: Record<Exclude<ShuntWay, 'brto'>, { names: { label: string; long: string }; sub: string; done: string }> = {
  parto: {
    names: { label: PROCEDURES.parto.label, long: PROCEDURES.parto.long },
    sub: 'a plug closes the shunt, gelatin sponge fills the varix',
    done: 'PARTO: a vascular plug occludes the gastrorenal shunt and gelatin sponge fills the fundal varices.',
  },
  carto: {
    names: { label: PROCEDURES.carto.label, long: PROCEDURES.carto.long },
    sub: 'coils close the shunt, gelatin sponge fills the varix',
    done: 'CARTO: coils occlude the gastrorenal shunt and gelatin sponge fills the fundal varices.',
  },
};
/** Whether the gastrorenal shunt was closed this way (a patient who loads closed with no record reads as BRTO). */
const closedBy = (p: Params, how: ShuntWay): boolean => !!p.occluded?.C5 && (occludedHow(p, 'C5') ?? 'brto') === how;
/** Close the gastrorenal shunt the way a Treat order says, record how, and show the gastric varices. */
function closeShunt(env: Env, how: ShuntWay): void {
  const p0 = currentParams();
  if (p0.spontaneous.C5 === false) { env.select({ type: 'organ', id: 'gastric' }); env.say(T.brtoNone); return; }
  const on = !!p0.occluded?.C5;
  const label = how === 'brto' ? W.lines.labels.brto : occlusionOf('C5', how)!.change;
  if (!on) updateParams((p) => { p.occluded = { ...p.occluded, C5: true }; p.occludedBy = { ...p.occludedBy, C5: how }; return p; }, { label });
  env.select({ type: 'organ', id: 'gastric' });
  if (on) env.say(T.brtoHave); else env.done(how === 'brto' ? T.brtoDone : SHUNT_CLOSURE[how].done);
}

// ── procedures ──
export interface Proc { id: string; icon: string; label: string; long: string; sub: string; placed?: (p: Params) => boolean;
  /** Pressed again while in place, the order takes itself out (its row wears the remove mark in place of the tick). */ again?: true; run(env: Env): void }
const P = W.procedures, SUB = W.lines.procSubs, T = TOAST_WORDS;
const proc = (id: keyof typeof P): { label: string; long: string } => P[id];
/** One treatment of the spleen: taking one takes the other down, pressing it again undoes it. */
const spleenOrder = (v: 1 | 2 | 3, name: string, sub: string, label: string): Proc => ({ id: `spleen${v}`, icon: 'occlude', label: name, long: name, sub, again: true,
  placed: (p) => (p.splenicRx | 0) === v, run: (env) => {
    const on = (currentParams().splenicRx | 0) === v;
    updateParams((p) => { p.splenicRx = on ? 0 : v; return p; }, { label: on ? W.lines.labels.spleenUntreated : label });
    env.select({ type: 'organ', id: 'spleen' });
    if (v === 3) env.done(on ? T.ligationOut : T.ligationDone);
  } });
/** The Procedures tab's orders, in the order. `placed` says a procedure is in place (its tile takes the accent tint and a tick). */
export function procedures(): Proc[] {
  const out: Proc[] = [
    { id: 'band', icon: 'band', ...proc('band'), sub: SUB.band, run: (env) => { env.select({ type: 'organ', id: 'varices' }); env.action({ kind: 'band' }); } },
    // (A procedure is done by its Treat button, as the TIPS is: the gastric balloon is the first step and goes up at once; the esophageal balloon, the second, is the varices card's switch.)
    { id: 'balloon', icon: 'balloon', ...proc('balloon'), sub: SUB.balloon, placed: (p) => !!(p.balloonGas || p.balloonEso), run: (env) => {
      const up = !!currentParams().balloonGas;
      if (!up) updateParams({ balloonGas: true }, { label: W.lines.labels.gastricBalloon });
      env.select({ type: 'organ', id: 'varices' });
      if (up) env.say(T.balloonUp); else env.done(T.balloonDone);
    } },
    // A TIPS is always right portal vein → right hepatic vein, so it is placed at once; a DIPS is portal vein → the intrahepatic IVC.
    { id: 'tips', icon: 'stent', ...proc('tips'), sub: SUB.tips, placed: (p) => !!p.tips.on, run: (env) => {
      const on = !!currentParams().tips.on;
      if (!on) updateParams({ tips: { on: true, d: currentParams().tips.d || 8 } }, { label: W.lines.labels.tips });
      env.select({ type: 'edge', id: 'TIPS' });
      if (on) env.say(T.tipsHave); else env.done(T.tipsDone);
    } },
    { id: 'dips', icon: 'stent', ...proc('dips'), sub: SUB.dips, placed: (p) => !!p.dips.on && !isGraft(p), run: (env) => {
      if (isGraft(currentParams())) { env.say(T.dipsGraft); return; }
      const on = !!currentParams().dips.on;
      if (!on) updateParams({ dips: { on: true, d: currentParams().dips.d || 8 } }, { label: W.lines.labels.dips });
      env.select({ type: 'edge', id: 'DIPS' });
      if (on) env.say(T.dipsHave); else env.done(T.dipsDone);
    } },
    // The surgical shunts, each its own order. A tap makes the shunt and shows its vessel, whose card takes it down.
    ...SURGICAL.map((s): Proc => ({ id: s.id, icon: 'shunt', label: s.proc ? P[s.proc as keyof typeof P].label : s.label, long: s.proc ? P[s.proc as keyof typeof P].long : s.label, sub: s.sub, placed: s.on, run: (env) => { placeShunt(env, s.id); } })),
    { id: 'brto', icon: 'occlude', ...proc('brto'), sub: SUB.brto, placed: (p) => closedBy(p, 'brto'), run: (env) => { closeShunt(env, 'brto'); } },
    // (owner, 2 Dec 2026: the other two ways to close the gastrorenal shunt are orders of their own; the model closes the same vessel, C5, and the patient records which way: `occludedBy`)
    ...(['parto', 'carto'] as const).map((how): Proc => ({
      id: how, icon: 'occlude', ...SHUNT_CLOSURE[how].names, sub: SHUNT_CLOSURE[how].sub, placed: (p) => closedBy(p, how), run: (env) => { closeShunt(env, how); },
    })),
    // The spleen's treatments are orders of their own, each named for what it does. Taking one in place takes the other down; pressing it again undoes it.
    ...W.lines.spleenOrders.map(([v, name, sub, label]): Proc => spleenOrder(v, name, sub, label)),
    // (for every patient, his card of 1 Jan 2027, docs/decisions.md: the tie leaves the spleen its collateral flow)
    spleenOrder(3, PROCEDURES.splenicLigation.label, SUB.splenicLigation, PROCEDURES.splenicLigation.label),
    { id: 'paracentesis', icon: 'needle', ...proc('paracentesis'), sub: SUB.paracentesis, run: (env) => env.select({ type: 'organ', id: 'abdomen' }) },
    // (living-donor transplantation and the shunt made with it, docs/approved/liver-graft.md; pressing one again takes it out)
    { id: 'ldlt', icon: 'graft', ...PROCEDURES.ldlt, sub: SUB.ldlt, placed: isGraft, again: true, run: (env) => {
      if (isGraft(currentParams())) { takeGraftOut(); env.select(null); env.done(T.graftOut); return; }
      updateParams((p) => transplant(p, GRAFT_ML.start), { label: PROCEDURES.ldlt.label, settle: true });   // (settled: its readings are the graft's from the first moment)
      env.select({ type: 'organ', id: 'graft' });
      env.done(T.graftDone);
    } },
    // (made with a graft only: in a patient's own liver the same tract is a DIPS)
    { id: 'hemi', icon: 'shunt', ...PROCEDURES.hemiportocaval, sub: SUB.hemi, placed: (p) => isGraft(p) && !!p.dips.on, again: true, run: (env) => {
      const p = currentParams();
      if (!isGraft(p)) { env.say(T.hemiNoGraft); return; }
      if (p.dips.on) {
        updateParams({ dips: { on: false } }, { label: 'Remove hemiportocaval shunt' });
        env.select(null); env.done(T.hemiOut); return;
      }
      updateParams({ dips: { on: true, d: HEMI_MM } }, { label: PROCEDURES.hemiportocaval.label });
      env.select({ type: 'edge', id: 'DIPS' });
      env.done(T.hemiDone);
    } },
  ];
  return out;
}

const SHOWN: Readonly<Record<string, () => boolean>> = { ldlt: graftShown, hemi: graftShown };
/** Whether an order is offered now: a graft's only where the graft is (graft/shown.ts), and any order in place, so it can be taken out. */
export const orderShown = (id: string): boolean => (SHOWN[id]?.() ?? true) || !!procedures().find((x) => x.id === id)?.placed?.(currentParams());

/** The order of the tab badges: how many drugs and standing orders run, and how many procedures are in place. */
export function ranOn(tab: TabId, p: Params): number {
  if (tab === 'drugs') return DRUG_IDS.filter((k) => p.drugs[k]).length + (p.anticoag ? 1 : 0) + (p.diuretics ? 1 : 0);
  if (tab === 'procs') return procedures().filter((x) => x.placed?.(p)).length;
  return 0;
}
