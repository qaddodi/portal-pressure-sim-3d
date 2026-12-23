// A question in a talk, answered on the figure: a slide, another patient, or a treatment on this one, each a slide of its own with a way back (docs/approved/lecture-remote.md).
// So a patient is never swapped under a slide's own card.
import type { Deck } from '../../decks/schema.ts';
import type { CopiedDeck, CopiedSlide } from '../../decks/hp/types.ts';
import type { Fp, Step, StepResult } from '../../decks/hp/numbers.ts';
import { toDeck } from '../../decks/hp/deck.ts';
import { putStates, snapsOf, useStates } from '../../decks/hp/calc.ts';
import { stateIndex } from '../../decks/hp/link.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { useEngine } from '../../engine/store.ts';
import { PSG, stentedBy } from '../../engine/hv-flag.ts';
import { useUi, type AskedRow, type Place } from '../ui-store.ts';
import { currentParams, dryRun, type Params } from '../action/params.ts';
import { commandWork } from '../treat/palette-orders.ts';
import { deckNeedsMaths, loadMaths } from '../type-faces.ts';
import { loadDeck } from './deck-of.ts';
import { tabName } from '../../decks/outline.ts';
import { UI } from '../strings.generated.ts';
import { goto, stopsOf } from './presenter-machine.ts';
import { stopOfSlide } from './slide-at.ts';
import { homeOf } from './home-of.ts';
import { tileOf, tileShown } from './kit/table-marks.js';

/** What stands on a card made for a question. */
export interface Said { title: string; line: string }

/** The state of the slide on show, which a question about its patient starts from; null in a talk whose slides have none yet. */
function stateNow(): StepResult | null {
  const { deck, stops, pos } = useUi.getState(), at = stops[pos.stop];
  return deck && at ? useStates.getState().results[deck.id]?.[stateIndex(at.kind, pos.stop, deck.slides.length)] ?? null : null;
}
/** The settings of the patient on show: the slide's own state's, so an order reads what the slide shows. */
export const askedParams = (): Params => stateNow()?.params ?? currentParams();

/** What a Treat or Change order does to the patient on show, as a step of the engine: the order itself, run on a copy. */
export function stepFor(group: string, title: string, n: number | null, from: Params): Step | null {
  let action: unknown = null, ran = false;
  const params = dryRun(from, () => {
    const work = commandWork({ say() {}, select() {}, action: (a) => { action = a; } }, group, title);
    if (work) { ran = true; work(n); }
  }) as Record<string, unknown>;
  if (!ran) return null;
  if (action) return { action };
  // (a step's settings are laid over the patient's, so one the order took away is named as none)
  for (const k of ['stenosis', 'thrombus', 'occluded']) {
    const had = (from as Record<string, Record<string, unknown>>)[k] ?? {}, has = params[k] as Record<string, unknown> | undefined;
    if (has) for (const id of Object.keys(had)) if (!(id in has)) has[id] = k === 'occluded' ? false : 0;
  }
  return JSON.stringify(params) === JSON.stringify(from) ? null : { params };
}

let count = 0;
/** The deck of one question: the patient before (for the readings' marks) and the patient asked about, on the whole figure. */
export function askedDeck(said: Said, tiles: string[], compare: boolean, head: string): { deck: Deck; copied: CopiedDeck } {
  const id = `aside-${++count}`;
  const slide = (x: Partial<CopiedSlide>): CopiedSlide => ({ id: 'asked', title: said.title, line: said.line, params: {}, cam: 'fit', ...x });
  const deck = toDeck({
    id, title: said.title, head, level: '', minutes: 1, summary: '', objectives: [], checks: [],
    slides: [slide({ id: 'before' }), slide({ data: 'tiles', tiles, delta: compare })],
  });
  return { deck, copied: copiedOf(id)! };
}

interface Opened { to: Place; made: readonly AskedRow[] | null }
/** `same`: it would change nothing for this patient; `gone`: something newer was asked, or it could not be made. */
export type Answer = 'open' | 'same' | 'gone';
let asked = 0;
/** Runs one question at a time: a newer one, or a talk that has moved on meanwhile, drops it. */
async function open(make: () => Promise<Opened | null | 'same'>): Promise<Answer> {
  const mine = ++asked, was = useUi.getState();
  const got = await make().catch((e: unknown) => { console.warn('[aside] could not be made', e); return null; });
  const now = useUi.getState();
  if (mine !== asked || !now.deck || now.deck !== was.deck || now.pos !== was.pos) return 'gone';
  if (!got || got === 'same') return got ?? 'gone';
  now.openAside(got.to, got.made);
  return 'open';
}
function madeOf(said: Said, before: StepResult, after: StepResult, compare: boolean, tiles = ['pv', 'ppg']): Opened {
  const from = useUi.getState().aside?.from.deck ?? useUi.getState().deck!;
  const head = (UI.decks as readonly { id: string; head?: string | null }[]).find((d) => d.id === from.id)?.head;
  const { deck, copied } = askedDeck(said, tiles, compare, tabName(from, head ?? null) ?? '');
  putStates(copied, [before, after]);
  // (its two slides alone: no closing questions stand behind it)
  return { to: { deck, stops: stopsOf(deck).slice(0, 3), pos: { stop: 2, beat: 0 } }, made: tiles.map((k) => rowOf(k, compare ? before.fp : null, after)) };
}
/** A reading for the hand, as its tile prints it. */
function rowOf(key: string, was: Fp | null, now: StepResult): AskedRow {
  const t = tileOf(key), shown = (fp: Fp) => { const v = fp[key]; return typeof v === 'number' ? (tileShown(key, v) * (t.x ?? 1)).toFixed(t.d ?? 1) : '\u2013'; };
  // (beside a stent the portal gradient is the PSG, as the slide's own tile says)
  const name = key === 'ppg' && stentedBy(now.params) ? PSG.name : t.t;
  return { name: `${name}, ${t.u}`, was: was ? shown(was) : null, now: shown(now.fp) };
}
/** The slide a question's card speaks of. */
const askedOn = (): string => { const ui = useUi.getState(); return homeOf((ui.aside?.from.pos ?? ui.pos).stop); };

const TILES: Readonly<Record<string, string[]>> = { Paracentesis: ['asc', 'ppg'] };
/** The patient on show after a treatment or a change. */
export const askOrder = (group: string, title: string, n: number | null, say: string): Promise<Answer> => open(async () => {
  const own = stateNow(), step = stepFor(group, title, n, askedParams());
  if (!step) return 'same';
  return after(own, step, say, TILES[title]);
});
/** The patient on show some days on. */
export const askDays = (days: number, say: string): Promise<Answer> => open(() => after(stateNow(), { days }, say));

async function after(own: StepResult | null, step: Step, title: string, tiles?: string[]): Promise<Opened> {
  const steps = own?.base ? [step] : [{ preset: useEngine.getState().presetId ?? 'healthy', params: currentParams() }, step];
  const got = await snapsOf(steps, own?.base), before = own?.base ? own : got[0]!;
  return madeOf({ title, line: `The patient of ${askedOn()}, with nothing else changed.` }, before, got.at(-1)!, true, tiles);
}

/** Another patient of the library. */
export const askPatient = (preset: string, label: string): Promise<Answer> => open(async () => {
  const [one] = await snapsOf([{ preset }]);
  return madeOf({ title: label, line: `Another patient, not the one of ${askedOn()}.` }, one!, one!, false);
});

/** A slide of this talk or of another: the room sees the slide it has until the other is ready. */
export const askSlide = (deckId: string, slideId: string): Promise<Answer> => open(async () => {
  const ui = useUi.getState(), home = ui.aside?.from;
  const own = [home, ui].find((p) => p?.deck?.id === deckId) as Place | undefined;
  const deck = own?.deck ?? await loadDeck(deckId);
  if (!deck) return null;
  if (!own && deckNeedsMaths(deck)) await loadMaths().catch(() => undefined);
  const stops = own?.stops ?? stopsOf(deck), stop = stopOfSlide(stops, slideId);
  return stop == null ? null : { to: { deck, stops, pos: goto(stops, stop) }, made: null };
});
