// The patient a compare button puts the model in, as the numbers the slide's charts read (its fingerprint and parameters), worked out off screen by the engine's 'sequence'. One function for the app and
// the tests (controls-run.ts gives it the live engine's `sequence`; tests/variant-state.test.ts gives it the host in node), so the chart, the card and the figure cannot be fed from different states.
import { patchOf, type CompareOpt } from '../../decks/controls.ts';
import type { VariantState } from './variant-words.ts';
import { deepMerge } from '../../engine/hales/portal/scenario.js';
import { inputSig } from './input-sig.ts';

/** What the engine's `sequence` gives (src/engine/client.ts): a step per answer. */
export type Seq = (steps: unknown[], base?: unknown) => Promise<{ fp?: unknown; snap?: unknown; params?: unknown }[]>;
/** The slide's state as the deck's calc keeps it (decks/hp/calc.ts). */
export interface Own { fp?: unknown; snap?: unknown; params?: unknown; base?: unknown }
export interface Picked { /** the model the figure eases to (a snapshot); absent for a parameter change, which the live model takes itself */ snap?: unknown; /** what the charts of the slide read; null: the slide's own */ state: VariantState | null }

const asState = (r: { fp?: unknown; params?: unknown; trail?: unknown } | undefined): VariantState | null =>
  (r?.fp ? { fp: r.fp as VariantState['fp'], params: r.params, ...(r.trail ? { trail: r.trail } : {}) } : null);

/** A patient button's key: the preset with the params, days and relax a button gives it (the original xKey). */
export const patientKey = (o: { preset: string; params?: unknown; days?: number }): string => o.preset + (o.params || o.days ? JSON.stringify([o.params, o.days]) : '');

/** The state a compare button gives: a patient (`preset`) is worked out from a fresh model, a parameter change from the slide's own base (`own.base`), another slide's state is that slide's (`other`).
 *  The slide's own button gives state null (its own fingerprint is what the slide reads). Results are kept per `cache` key, so a button is worked out once. */
/** The slide's own step and the state its days start from (the slide before's settled model): a parameter button on a slide that lives days replays them (`replayOf`). */
export interface Replay { step: { params?: unknown; days?: number; [k: string]: unknown }; base: unknown }
/** The replay a parameter button needs on slide i: only a slide that lives days (its own step has `days`), and only once the slide before's state is in. */
export function replayOf(step: Replay['step'] | undefined, before: Own | undefined, force = false): Replay | undefined {
  return step && (force || (step.days ?? 0) > 0) && !step.sameAs && !step.restoreStep && before?.base ? { step, base: before.base } : undefined;
}
/** Whether a compare row has a button that changes the slide's own action (decks/controls.ts `action`): its slide is replayed from the slide before even when it lives no days itself. */
export const changesAction = (opts: readonly CompareOpt[] | undefined): boolean => !!opts?.some((o) => o.action);
/** The slide's action with a button's change laid on each action of the same kind (the others stay): `{ kind: 'paracentesis', albumin: true }` on a tap gives the tap its albumin. */
export function patchAction(action: unknown, patch: Record<string, unknown>): unknown {
  const put = (a: unknown): unknown => (a && typeof a === 'object' && (patch.kind == null || (a as { kind?: unknown }).kind === patch.kind) ? { ...(a as object), ...patch } : a);
  return Array.isArray(action) ? action.map(put) : put(action);
}

/** The answers that have arrived (a pending one is still queued). */
const arrived = new WeakSet<Promise<Picked>>();
/** `ctx.press`: this is a button press, which must not wait in the queue of the second engine behind the deck's own states
 *  (the whole deck, 20 s in node and far more on a phone: "No stent" changed nothing for the first minute, tips-complete 1, 29 Nov).
 *  An answer worked out ahead and still pending is raced by the same step worked out by `seq` (the live engine's); the first to arrive is kept. */
export function variantStateOf(
  seq: Seq, cache: Map<string, Promise<Picked>>, ctx: { slideKey: string; replay?: Replay; press?: boolean }, o: CompareOpt, own: Own | undefined, other: Own | undefined,
): Promise<Picked | null> {
  const keep = (key: string, make: () => Promise<Picked>): Promise<Picked> => {
    const p = cache.get(key);
    if (p && (!ctx.press || arrived.has(p))) return p;
    const q = make();
    const mine = (x: Promise<Picked>): Promise<Picked> => { x.then(() => arrived.add(x), () => { if (cache.get(key) === x) cache.delete(key); }); return x; };
    if (!p) { cache.set(key, mine(q)); return q; }
    // (pending ahead of us: whichever arrives first answers, and is the one the cache keeps)
    mine(q);
    const first = Promise.race([p, q]);
    // (the answer kept is marked as arrived like any other: unmarked, every later press found it "pending" and worked the whole patient out again on the live worker, 13 s for Ten years 6's diuretics,
    //  and queued the model behind it: the ?audit capture paid it for each view of the slide, 13 Dec)
    first.then((r) => { const kept = Promise.resolve(r); arrived.add(kept); cache.set(key, kept); }, () => {});
    return first;
  };
  // (a kept answer is the answer to its INPUTS: the steps and the state they start from are part of its key, so a button is never given the patient another start made)
  const work = (key: string, steps: unknown[], base: unknown, then: (r: Awaited<ReturnType<Seq>>) => Picked): Promise<Picked> =>
    keep(`${key}|${inputSig([steps, base ?? null])}`, () => seq(steps, base).then(then));
  if (o.preset) {
    const step = { preset: o.preset, ...(o.params ? { params: o.params } : {}), ...(o.days ? { days: o.days } : {}) };
    return work(`patient|${patientKey(o as { preset: string })}`, [step], undefined, (r) => ({ snap: r[0]?.snap, state: o.own ? null : asState(r[0]) }));
  }
  if (o.how === 'params') {
    // a slide that lives days (diuretics over 28 days, four years of disease): the button's choice is made where the slide's days begin, and the days are lived again with it. Laid on the
    // slide's END (the old way) a slow treatment changed nothing: diuretics act on the ascites over days, so "No diuretics" read the same litres as "Diuretics" (Ascites 14, Ten years 6, 26 Nov)
    // (a button with days of its own lives them from where it is pressed, the slide's settled state, as on any slide (below): "With the stent", 1 day, on a slide that lived 60 days
    //  relived the 60 days with the stent in from day one and read a right atrium that FELL, under words that say more blood returns, and unlike the same patient's stent in the other TIPS talk,
    //  review 4 Dec W-09. Only a button without days of its own makes its choice where the slide's days begin.)
    // a button that changes the slide's own action (a tap with albumin): the slide's step is lived again from the slide before's state with the action changed and the button's own days after
    // it, so the choice is made at the tap, where the model makes it, and the kidney's next day carries it. The slide's own button keeps the slide's own state.
    if (o.action && ctx.replay && !o.own) {
      const { step, base } = ctx.replay;
      const params = deepMerge((step.params ?? {}) as Record<string, unknown>, (o.params ?? {}) as Record<string, unknown>);
      const run = { ...step, params, action: patchAction(step.action, o.action), days: o.days ?? 0 };
      return work(`action|${ctx.slideKey}|${JSON.stringify([o.params ?? {}, o.action, o.days ?? 0])}`, [run], base, (r) => ({ snap: r[0]?.snap, state: asState(r[0]) }));
    }
    if (ctx.replay && !o.days) {
      if (o.own) return Promise.resolve({ snap: own?.snap, state: null });
      // (the days are lived again WITH their trail, so the slide's time-lapse chart draws the button's run: "No albumin" said 2.7 g/dL and 1.2 L over a chart that still drew
      //  long-term albumin's 3.6 g/dL and 0.5 L, capture 94f3447, Albumin 4)
      const { step, base } = ctx.replay;
      const params = deepMerge((step.params ?? {}) as Record<string, unknown>, (o.params ?? {}) as Record<string, unknown>);
      return work(`replay|${ctx.slideKey}|${JSON.stringify(o.params ?? {})}`, [{ ...step, params }], base, (r) => ({ snap: r[0]?.snap, state: asState(r[0]) }));
    }
    if (o.own || !own?.base) return Promise.resolve(o.own ? { state: null } : null);
    // a button whose treatment takes weeks to show (partial splenic embolization) lives its days at the change, and the figure eases to where they end
    if (o.days) {
      const step = { params: o.params ?? {}, days: o.days };
      return work(`days|${ctx.slideKey}|${JSON.stringify(step)}`, [step], own.base, (r) => ({ snap: r[0]?.snap, state: asState(r[0]) }));
    }
    return work(`params|${ctx.slideKey}|${JSON.stringify(o.params ?? {})}`, [{ params: o.params ?? {} }], own.base, (r) => ({ state: asState(r[0]) }));
  }
  const at = other ?? own;
  return Promise.resolve({ snap: at?.snap, state: o.own ? null : asState(at) });
}

/** A what-if slider at x as a parameter button (the value at each of its paths): the same change the live model is eased by (controls-run.ts dragWhatIf), so the slide's charts read it as they read a button's. */
export const sliderOpt = (paths: readonly string[], x: number): CompareOpt => ({ label: `what if ${paths.join()} ${x}`, how: 'params', params: patchOf(paths, x) } as CompareOpt);
