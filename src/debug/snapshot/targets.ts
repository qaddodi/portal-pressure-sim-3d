// What a snapshot may ask for, and the check that stands in front of every request (docs/snapshot.md). Pure: a Node test drives it.
// The first API is restricted to the synthetic teaching presets, the four views and the looks the app has. Unknown fields, non-finite numbers, bad combinations,
// path separators and duplicate output ids are all refused by name before the page moves.
import { LOOK_IDS } from '../../looks/looks.ts';
import { LOOK_VIEWS, type LookView } from '../look-states.ts';
import { UI } from '../../ui/strings.generated.ts';
import { SnapshotError, type AnyTarget, type MicroTarget, type SlideTarget, type Target } from './types.ts';

const KEYS = ['id', 'preset', 'view', 'look', 'orbitDeg', 'panel', 'chevrons'] as const;
const SLIDE_KEYS = ['kind', 'id', 'deck', 'slide', 'beat', 'hides', 'look', 'chevrons'] as const;
/** Keys a slide target may carry and need not: the phone's docked view and a title or check stop. */
const SLIDE_OPTIONAL = ['dock', 'edge', 'step', 'lapse'] as const;
const MICRO_KEYS = ['kind', 'id', 'preset', 'view', 'stain', 'look', 'chevrons'] as const;
/** The talks and their slides' ids, as the page (or the runner, in Node) has them loaded: what a slide target is checked against. Left out, a slide's deck and id are checked for their shape only. */
export type DeckIndex = Record<string, readonly { id: string; beats: number }[]>;
const PANELS = ['none', 'pressure'] as const;
/** A file name the runner may write: letters, digits, dot, dash, underscore, never a separator or a leading dot. */
export const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
/** Views the first coordinator can reach with the Tests card open or closed. Lobule and Sinusoid are microscopy: their own batch (docs/snapshot.md, PR 4). */
export const BODY_VIEWS: readonly LookView[] = ['anatomic', 'circuit'];

/** The instruments that draw a strip across time: no still of one is a true picture of it (the audit's capture-settle.ts LIVE list is the same six). */
export const MOVING_TOOLS: readonly string[] = ['vitals', 'trace', 'doppler', 'endo-scope', 'eus-ppg', 'ir'];

/** The index of a talk's title or check stop among its stops (the first and the last, presenter-machine `stopsOf`), or -1 when the talk has no such stop. */
export const edgeStopOf = (stops: readonly { kind: string }[], edge: 'title' | 'check'): number => {
  const at = edge === 'title' ? 0 : stops.length - 1;
  return stops[at]?.kind === edge ? at : -1;
};

export const registeredPresets = (): string[] => UI.presets.map((p) => p.id);

/** The id, look and chevrons every kind of target carries, checked once. */
function common(o: Record<string, unknown>, seen: ReadonlySet<string>, bad: (c: string, m: string) => never): void {
  if (typeof o.id !== 'string' || !SAFE_ID.test(o.id)) bad('bad-id', `id must match ${SAFE_ID} (no path separators): ${JSON.stringify(o.id)}`);
  if (seen.has(o.id as string)) bad('duplicate-id', `output id ${o.id} is used twice`);
  if (typeof o.look !== 'string' || !(LOOK_IDS as readonly string[]).includes(o.look)) bad('unknown-look', `no look called ${JSON.stringify(o.look)}`);
  if (typeof o.chevrons !== 'boolean') bad('bad-chevrons', 'chevrons is true or false');
}
function exact(o: Record<string, unknown>, keys: readonly string[], bad: (c: string, m: string) => never, optional: readonly string[] = []): void {
  for (const k of Object.keys(o)) if (!keys.includes(k) && !optional.includes(k)) bad('unknown-field', `unknown field ${JSON.stringify(k)}`);
  for (const k of keys) if (!(k in o)) bad('missing-field', `missing field ${k}`);
}

/** The target checked and copied, or a SnapshotError naming what was wrong. `seen` is the ids already taken in this run (a duplicate output id is refused).
 *  A target with `kind: 'slide'` or `kind: 'micro'` is the other kinds; none is the body (Anatomy, Circuit, the Tests card). */
export function checkTarget(t: unknown, seen: ReadonlySet<string> = new Set(), presets: readonly string[] = registeredPresets(), decks?: DeckIndex): Target {
  const r = checkAny(t, seen, presets, decks);
  if ('kind' in r) throw new SnapshotError('wrong-kind', 'target', `a ${r.kind} target where a body target was expected`);
  return r;
}

export function checkAny(t: unknown, seen: ReadonlySet<string> = new Set(), presets: readonly string[] = registeredPresets(), decks?: DeckIndex): AnyTarget {
  const bad = (code: string, msg: string): never => { throw new SnapshotError(code, 'target', msg); };
  if (!t || typeof t !== 'object' || Array.isArray(t)) return bad('target-shape', 'a target is an object');
  const o = t as Record<string, unknown>;
  if ('kind' in o && o.kind !== 'slide' && o.kind !== 'micro') bad('unknown-kind', `no kind of target called ${JSON.stringify(o.kind)}`);
  if (o.kind === 'slide') return checkSlide(o, seen, bad, decks);
  if (o.kind === 'micro') return checkMicro(o, seen, presets, bad);
  return checkBody(o, seen, presets, bad);
}

function checkSlide(o: Record<string, unknown>, seen: ReadonlySet<string>, bad: (c: string, m: string) => never, decks?: DeckIndex): SlideTarget {
  exact(o, SLIDE_KEYS, bad, SLIDE_OPTIONAL);
  common(o, seen, bad);
  if ('dock' in o && typeof o.dock !== 'boolean') bad('bad-dock', `dock is true or false: ${JSON.stringify(o.dock)}`);
  if ('lapse' in o && o.lapse !== undefined && o.lapse !== 'start' && o.lapse !== 'end') bad('bad-lapse', `lapse is 'start' or 'end': ${JSON.stringify(o.lapse)}`);
  if ('edge' in o && o.edge !== 'title' && o.edge !== 'check') bad('bad-edge', `edge is 'title' or 'check': ${JSON.stringify(o.edge)}`);
  if (o.edge !== undefined && (o.slide !== o.edge || o.beat !== 0)) bad('bad-edge', `a ${String(o.edge)} stop is asked with slide '${String(o.edge)}' and beat 0`);
  if (typeof o.deck !== 'string' || !SAFE_ID.test(o.deck)) bad('unknown-deck', `deck must be a talk's id: ${JSON.stringify(o.deck)}`);
  if (typeof o.slide !== 'string' || !SAFE_ID.test(o.slide)) bad('unknown-slide', `slide must be a slide's id: ${JSON.stringify(o.slide)}`);
  const wholeBeat = typeof o.beat === 'number' && Number.isInteger(o.beat) && o.beat >= 0 && o.beat < 16;
  if (o.beat !== 'rest' && !wholeBeat) bad('bad-beat', `beat is a whole number from 0 or 'rest': ${JSON.stringify(o.beat)}`);
  // (a procedure step is a whole number from 0, on a numbered beat: 'rest' is where a link lands, which no step is counted from)
  if ('step' in o && o.step !== undefined) {
    if (typeof o.step !== 'number' || !Number.isInteger(o.step) || o.step < 0 || o.step > 63) bad('bad-step', `step is a whole number from 0 to 63: ${JSON.stringify(o.step)}`);
    if (!wholeBeat) bad('bad-step', 'a procedure step needs a numbered beat, the one the procedure plays on');
  }
  const wordsOk = Array.isArray(o.hides) && o.hides.every((h) => typeof h === 'string' && h.length >= 3 && h.length <= 200);
  if (!wordsOk) bad('bad-hides', 'hides is a list of words (3 to 200 letters each) the picture must not carry');
  if (decks) {
    const slides = decks[o.deck as string];
    if (!slides) bad('unknown-deck', `no talk called ${o.deck}`);
    const s = o.edge ? { beats: 1 } : slides!.find((x) => x.id === o.slide);
    if (!s) bad('unknown-slide', `the talk ${o.deck} has no slide called ${o.slide}`);
    if (typeof o.beat === 'number' && o.beat >= s!.beats) bad('bad-beat', `the slide ${o.slide} has ${s!.beats} beat(s); beat ${o.beat} is past its last`);
  }
  return {
    kind: 'slide', id: o.id as string, deck: o.deck as string, slide: o.slide as string, beat: o.beat as SlideTarget['beat'],
    ...(typeof o.step === 'number' ? { step: o.step } : {}),
    hides: [...(o.hides as string[])], look: o.look as string, chevrons: o.chevrons as boolean,
    ...(o.dock !== undefined ? { dock: o.dock as boolean } : {}), ...(o.edge !== undefined ? { edge: o.edge as 'title' | 'check' } : {}),
    ...(o.lapse !== undefined ? { lapse: o.lapse as 'start' | 'end' } : {}),
  };
}

function checkMicro(o: Record<string, unknown>, seen: ReadonlySet<string>, presets: readonly string[], bad: (c: string, m: string) => never): MicroTarget {
  exact(o, MICRO_KEYS, bad);
  common(o, seen, bad);
  if (typeof o.preset !== 'string' || !presets.includes(o.preset)) bad('unknown-preset', `no preset called ${JSON.stringify(o.preset)}`);
  if (o.view !== 'lobule' && o.view !== 'sinusoid') bad('unknown-view', `microscopy is the lobule or the sinusoid: ${JSON.stringify(o.view)}`);
  if (o.stain !== 'gross' && o.stain !== 'trichrome') bad('unknown-stain', `no stain called ${JSON.stringify(o.stain)}`);
  return {
    kind: 'micro', id: o.id as string, preset: o.preset as string, view: o.view as MicroTarget['view'],
    look: o.look as string, stain: o.stain as MicroTarget['stain'], chevrons: o.chevrons as boolean,
  };
}

function checkBody(o: Record<string, unknown>, seen: ReadonlySet<string>, presets: readonly string[], bad: (c: string, m: string) => never): Target {
  exact(o, KEYS, bad);
  common(o, seen, bad);
  if (typeof o.preset !== 'string' || !presets.includes(o.preset)) bad('unknown-preset', `no preset called ${JSON.stringify(o.preset)}`);
  if (typeof o.view !== 'string' || !LOOK_VIEWS.includes(o.view as LookView)) bad('unknown-view', `no view called ${JSON.stringify(o.view)}`);
  if (typeof o.orbitDeg !== 'number' || !Number.isFinite(o.orbitDeg) || Math.abs(o.orbitDeg) > 360) bad('bad-orbit', `orbitDeg must be a finite number within 360: ${String(o.orbitDeg)}`);
  if (typeof o.panel !== 'string' || !(PANELS as readonly string[]).includes(o.panel)) bad('unknown-panel', `no panel called ${JSON.stringify(o.panel)}`);
  const t2: Target = {
    id: o.id as string, preset: o.preset as string, view: o.view as LookView, look: o.look as string,
    orbitDeg: o.orbitDeg as number, panel: o.panel as Target['panel'], chevrons: o.chevrons as boolean,
  };
  if (!BODY_VIEWS.includes(t2.view)) bad('view-not-supported', `${t2.view} is microscopy: it is a micro target (kind: 'micro'), not a body one`);
  if (t2.orbitDeg !== 0 && t2.view !== 'anatomic') bad('bad-combination', 'a turned figure is the anatomic view only');
  if (t2.panel === 'pressure' && t2.view === 'circuit') bad('bad-combination', 'the Pressure pane is asked with the anatomic view here');
  return t2;
}

/** A whole list of body targets checked together (duplicates across the list refused). */
export function checkTargets(list: readonly unknown[], presets?: readonly string[]): Target[] {
  const seen = new Set<string>(), out: Target[] = [];
  for (const t of list) { const c = checkTarget(t, seen, presets); seen.add(c.id); out.push(c); }
  return out;
}
/** A whole list of targets of any kind checked together. */
export function checkAll(list: readonly unknown[], presets?: readonly string[], decks?: DeckIndex): AnyTarget[] {
  const seen = new Set<string>(), out: AnyTarget[] = [];
  for (const t of list) { const c = checkAny(t, seen, presets, decks); seen.add(c.id); out.push(c); }
  return out;
}
