// The chart data worked out at build time (scripts/bake-charts.mjs, make.ts), as the page reads it. Every chart asks here first and gets its numbers on the spot (no worker, no sweep, no empty first frame);
// what is not here (a what-if slider's value, a learner's own patient, a deck edited since the bake) is worked out live as before, drawn over the baked state when there is one.
// A deck's file is fetched when its talk opens (`loadBakedDeck`, bounded: a missing or late file only means the live path); under node (a test) it is read from disk.
import { bakedCutOf } from '../../../decks/hp/copied-of.ts';
import { clock } from '../../../clock/frame.ts';
import { forBuild } from '../../../pwa/for-build.ts';
import { BAKE_VERSION, engineKey, deckSig, fnv } from './key.ts';
import type { Trace } from '../../talk/table-wave.ts';
import type { StepResult } from '../../../decks/hp/numbers.ts';

/** One state of a deck as a chart reads it (the engine's seqStep, without the snapshots). */
export interface BakedState { fp: Record<string, number | null | undefined>; params?: unknown; trail?: unknown; start?: unknown; before?: unknown }
export interface BakedDeck {
  v: number;
  /** the engine and format key (key.ts engineKey) */
  key: string;
  sig: string;
  /** results[i] of the deck's chain (calc.ts): slide i's state */
  states: (BakedState | null)[];
  /** the whole of each slide's chain result, snapshots and all (results.ts): the talk opens on them with no wait on the second engine */
  results?: BakedResults;
  /** curveKey(tool, `${deck}/${slide}`) → the curve's (or course's) worked out result */
  curves: Record<string, unknown>;
  /** the all-patients series, by slide id */
  cohort: Record<string, unknown>;
  /** the ladders' rows and healthy reference, by slide id */
  ladders: Record<string, unknown>;
  /** a summary table's own rows (a patient no slide shows), by slide id: one fingerprint for each row spec, null for a row of a slide */
  tables: Record<string, (Record<string, number | null | undefined> | null)[]>;
  /** a summary table's Doppler column: one trace for each row spec (packTrace, WAVE_SECS long), null where the model gave none, by slide id */
  waves: Record<string, (Trace | null)[]>;
  /** the healthy patient, and the patients no slide shows that this deck's planes draw (by patientKey) */
  healthy: Record<string, number | null | undefined> | null;
  patients: Record<string, Record<string, number | null | undefined> | null>;
}

// One file for each deck (a talk is fetched when it opens, with its words: about a tenth of the whole), named by the engine key.
const fetched = new Map<string, BakedDeck>();   // (in, not yet checked against the deck's words)
const held = new Map<string, BakedDeck>();      // (in and checked: what the charts read)
const loading = new Map<string, Promise<void>>();
const browser = typeof window !== 'undefined' && typeof fetch !== 'undefined';
export const CHARTS_FETCH_MS = 6000;

/** Where a deck's file is (its name carries the engine key, so a new engine is a new file and an old copy is never read for it). */
// (one file a talk for every screen: a screen that cuts a slide once more reads it through `forScreen`, below; review 16 Dec, lane 23)
export const chartsFile = (deckId: string): string => `baked/charts-${engineKey()}-${deckId}.json`;

/** Lays a parsed file in when it is the one for this engine (it is read only after `trustBaked` has matched it with the deck). */
export function setBaked(id: string, b: BakedDeck | null): boolean {
  held.delete(id);
  if (b && b.v === BAKE_VERSION && b.key === engineKey()) { fetched.set(id, b); return true; }
  fetched.delete(id);
  return false;
}
export const forgetBaked = () => { held.clear(); fetched.clear(); loading.clear(); waiting.clear(); fetching.clear(); };

/** Fetches a deck's file once. The talk waits for it at most CHARTS_FETCH_MS and then opens; the transfer is never cut. A file that comes after the wait is laid in when it comes, the deck's
 *  words are matched with it again (trustBaked) and `onBakedLate` hears it, so the talk's states switch from the live chain to the file. Before (6 Dec), the wait aborted the transfer: a file
 *  that came behind a busy boot (a phone still building its figure, a talk resumed at load) was thrown away and the whole talk was worked out live for the session. Sites 10 to 11 waited on
 *  that chain on an iPhone, and a headless run logged "signal is aborted" with the file 94 kB and 0.3 s away. */
export function loadBakedDeck(id: string): Promise<void> {
  let p = loading.get(id);
  if (!p) { p = browser ? waitFor(fetchOnce(id), CHARTS_FETCH_MS) : Promise.resolve(); loading.set(id, p); }
  return p;
}
// (one transfer for each deck, whoever asks: the talk waits for it at most CHARTS_FETCH_MS, the printed notes for all of it)
const fetching = new Map<string, Promise<void>>();
const fetchOnce = (id: string): Promise<void> => { let p = fetching.get(id); if (!p) { p = fetchDeck(id); fetching.set(id, p); } return p; };
/** The deck's file, waited for until it is in or has failed (no time limit of the talk's own): the printed notes wait for their charts and never print a card that is still "working this out". */
export const loadBakedDeckWhole = (id: string): Promise<void> => (browser ? fetchOnce(id) : Promise.resolve());
/** `p`, or nothing once `ms` of real time have gone (p goes on). */
export function waitFor(p: Promise<void>, ms: number): Promise<void> {
  return new Promise<void>((done) => { const t = clock.afterReal(() => done(), ms); void p.finally(() => { clock.cancel(t); done(); }); });
}
async function fetchDeck(id: string): Promise<void> {
  try {
    const env = (import.meta as { env?: { BASE_URL?: string } }).env;
    const r = await fetch(forBuild(`${env?.BASE_URL ?? '/'}${chartsFile(id)}`));
    if (r.ok) layIn(id, (await r.json()) as BakedDeck);
  } catch (e) { console.warn(`[talk] baked chart data for ${id} unavailable, working it out live:`, e instanceof Error ? e.message : e); }
}
// (the decks whose words were matched while their file was still on its way: matched again when it comes)
const waiting = new Map<string, { id: string; slides: readonly unknown[] }>();
const late = new Set<(id: string) => void>();
/** Hears a deck's file that came after its talk opened and now matches the deck (calc.ts adopts its states). Returns the remover. */
const lateResults = new Set<(id: string) => void>();
/** Hears a deck's file whose chain results may be read (decodeResults checks the chain itself), whether or not its words matched the deck
 *  (a short phone's extra cut changes the words, not the chain). */
export function onBakedResultsLate(fn: (id: string) => void): () => void { lateResults.add(fn); return () => lateResults.delete(fn); }
/** A deck's baked chain results, from the file even where its words did not match: the results are checked by their own chain signature (decodeResults), not by the words. */
export const bakedResultsById = (id: string): BakedResults | undefined => (held.get(id) ?? fetched.get(id))?.results;
export function onBakedLate(fn: (id: string) => void): () => void { late.add(fn); return () => late.delete(fn); }
/** A deck's file as it arrives: laid in, and when its talk opened before it came, matched with the deck again and announced (onBakedLate). */
export function layIn(id: string, b: BakedDeck): void {
  if (!setBaked(id, b)) return;
  const deck = waiting.get(id);
  if (!deck) return;
  waiting.delete(id);
  if (trustBaked(deck)) for (const fn of late) fn(id);
  // (the states have their own check, the chain's signature, so they are heard even where the words did not match)
  for (const fn of lateResults) fn(id);
}

/** Under node (a test, a script) a deck's file is read from disk when it is there. `PPS_NO_BAKED=1` skips it (the maker, a test of the live path). */
function readDiskDeck(id: string): void {
  try {
    const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown; env?: Record<string, string | undefined> } }).process;
    if (browser || fetched.has(id) || !proc?.getBuiltinModule || proc.env?.PPS_NO_BAKED) return;
    const fs = proc.getBuiltinModule('node:fs') as typeof import('node:fs');
    setBaked(id, JSON.parse(fs.readFileSync(new URL(`../../../../public/${chartsFile(id)}`, import.meta.url), 'utf8')) as BakedDeck);
  } catch { /* none on disk */ }
}

/** Matches a deck's file with the deck as it now is (the words it was made from): equal, the charts read it; else it is dropped and the live path runs. Call it where the deck is loaded. Returns whether the deck has baked data. */
export function trustBaked(deck: { id: string; slides: readonly unknown[] }): boolean {
  readDiskDeck(deck.id);
  const b = fetched.get(deck.id);
  // (the file is made at the cuts every screen shares; this screen may cut a slide once more: the file is matched with the deck at the baked cuts, and read through this screen's slides)
  const cut = bakedCutOf(deck.id), signed = cut && cut.slides !== deck.slides ? cut : null;
  if (b && b.sig === deckSig(signed ?? deck)) { held.set(deck.id, signed ? forScreen(b, deck.id, signed.slides, deck.slides as readonly { id: string }[]) : b); waiting.delete(deck.id); return true; }
  held.delete(deck.id);
  if (!b) waiting.set(deck.id, deck);   // (no file yet: it may still come, lateIn)
  return false;
}
/** The file of a talk as a screen that cuts some slides once more reads it: each slide's state, curve, ladder, table and wave by its own id, a part the file does not have reading the slide it
 *  was cut from (`ascites-3` reads `ascites`: a later part shows the patient and the chart of its slide). Pure. */
export function forScreen(b: BakedDeck, deckId: string, cut: readonly { id: string }[], shown: readonly { id: string }[]): BakedDeck {
  const at = new Map(cut.map((s, i) => [s.id, i] as const));
  const srcOf = (id: string): string | null => (at.has(id) ? id : at.has(id.replace(/-\d+$/, '')) ? id.replace(/-\d+$/, '') : null);
  const parts = new Map<string, string[]>();
  for (const s of shown) { const k = srcOf(s.id); if (k && k !== s.id) parts.set(k, [...(parts.get(k) ?? []), s.id]); }
  const alias = <T,>(rec: Record<string, T> | undefined): Record<string, T> => {
    const o: Record<string, T> = { ...rec };
    for (const [k, ids] of parts) if (rec && k in rec) for (const id of ids) o[id] = rec[k]!;
    return o;
  };
  // (a curve's or a menu's key is [`<deck>/<slide>`, its tool or rows], curve/data.ts curveKey, menu/work.ts menuKey)
  const curves: Record<string, unknown> = { ...b.curves };
  for (const [key, v] of Object.entries(b.curves)) {
    let k: unknown;
    try { k = JSON.parse(key); } catch { continue; }
    if (!Array.isArray(k) || typeof k[0] !== 'string' || !k[0].startsWith(`${deckId}/`)) continue;
    for (const id of parts.get(k[0].slice(deckId.length + 1)) ?? []) curves[JSON.stringify([`${deckId}/${id}`, ...k.slice(1)])] = v;
  }
  const states = shown.map((s) => { const k = srcOf(s.id); return k == null ? null : b.states[at.get(k)!] ?? null; });
  return { ...b, states, curves, cohort: alias(b.cohort), ladders: alias(b.ladders), tables: alias(b.tables), waves: alias(b.waves) };
}

/** A trusted deck's baked data, by the deck's id (null: none, or not for these words). */
export const bakedById = (id: string): BakedDeck | null => held.get(id) ?? null;
/** The baked curve (or course) for a card's key, from the deck its id names (`<deck>/<slide>`). */
export const bakedCurve = (id: string | undefined, key: string): unknown | null => (id ? held.get(id.split('/')[0]!)?.curves[key] ?? null : null);
/** A patient no slide shows, from any deck's file. */
export function bakedPatient(key: string): Record<string, number | null | undefined> | null {
  for (const d of held.values()) if (key in d.patients) return d.patients[key] ?? null;
  return null;
}
export function bakedHealthy(): Record<string, number | null | undefined> | null {
  for (const d of held.values()) if (d.healthy) return d.healthy;
  return null;
}

// A deck's whole chain results (the engine's seqStep of every slide: the fingerprint, the snapshots the figure eases to, the parameters, the trail), worked out at build time and shipped in the deck's
// baked file, so a talk opens with every slide's state in hand and no slide waits on the second engine's chain. (1 Dec: "going from slide 6 to 7 in ascites takes sooooo long": the SAAG slide's
// state was the fourth step of a chain that ran one step after the other, 3.3 s in node and ten times that on a phone, and the viewer was ahead of it.) The text keeps every digit the engine had
// (the file's other numbers are cut to 8): the figure eases to the very state the live chain would have made, and a Float32Array comes back as one.
type Any = any;
const KINDS: Record<string, new (a: number[]) => unknown> = { Float32Array, Float64Array, Int32Array, Uint8Array, Uint16Array, Int16Array, Uint32Array } as Any;

/** What a deck's chain asks of the engine, as a short word: a file made from other steps (the chain's code moved) is not used. */
export const chainSig = (steps: readonly unknown[]): string => fnv(JSON.stringify(steps));

/** The baked part: each slide's result as text (the same text shared), and which text each slide reads. */
export interface BakedResults { chain: string; blobs: string[]; at: number[] }

const enc = (_k: string, v: unknown) => (ArrayBuffer.isView(v) && !(v instanceof DataView) ? { $t: v.constructor.name, a: Array.from(v as Float64Array) } : v);
const dec = (_k: string, v: Any) => (v && typeof v === 'object' && typeof v.$t === 'string' && Array.isArray(v.a) && KINDS[v.$t] ? new KINDS[v.$t]!(v.a) : v);

/** One state as text and back, with its typed arrays kept (starts.ts: a patient as a question's slide starts it). */
export const encodeState = (v: unknown): string => JSON.stringify(v, enc);
export const decodeState = <T,>(text: string): T => JSON.parse(text, dec) as T;

/** `results[i]` is slide i's result (null: none). */
export function encodeResults(steps: readonly unknown[], results: readonly (StepResult | undefined | null)[]): BakedResults {
  const blobs: string[] = [], seen = new Map<string, number>(), at: number[] = [];
  for (const r of results) {
    if (!r) { at.push(-1); continue; }
    const s = JSON.stringify(r, enc);
    let k = seen.get(s);
    if (k === undefined) { k = blobs.length; blobs.push(s); seen.set(s, k); }
    at.push(k);
  }
  return { chain: chainSig(steps), blobs, at };
}

/** The deck's results from its baked part, or null when it is not whole (a slide without its result) or was made from other steps. */
export function decodeResults(b: BakedResults | undefined, steps: readonly unknown[], slides: number): StepResult[] | null {
  if (!b || b.chain !== chainSig(steps) || b.at.length !== slides || b.at.some((k) => k < 0 || !b.blobs[k])) return null;
  // (a text shared by slides is parsed for each: the slides must not share one object)
  return b.at.map((k) => JSON.parse(b.blobs[k]!, dec) as StepResult);
}
