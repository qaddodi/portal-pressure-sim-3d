// What only the printed lecture notes read (owner, 1 Dec 2026: "every card we can add" goes in the notes): the model's own recorded seconds for the cards that draw a run, worked out at build time
// (scripts/bake-charts.mjs, notes-make.ts) from each slide's own state on the engine: the Doppler's record of its vessel, the beat card's pressures, a procedure graph's line. One file for each
// deck, apart from the charts file, so a talk opens exactly as before and the notes fetch theirs only when Print notes is pressed (nothing here is in the
// first load). Under node (a test) it is read from disk.
import { BAKE_VERSION, engineKey, deckSig, fnv } from './key.ts';
import { waitFor } from './store.ts';

/** The notes file's format (with the engine key and BAKE_VERSION it names the file; 2: ...; 4: a hepatic vein's Doppler recorded with the breath held, notes-make.ts BREATH_HELD_KINDS). */
export const NOTES_VERSION = 4;
export const notesKey = (): string => fnv(`${engineKey()}|notes|${NOTES_VERSION}|${BAKE_VERSION}`);
export const notesFile = (deckId: string): string => `baked/notes-${notesKey()}-${deckId}.json`;

/** A recording of the model's samples: the first sample's model time, the step between them, and each channel's values (the engine's own, to the precision a trace can show). */
export interface RecPack { t0: number; dt: number; ch: Partial<Record<'ph' | 'vel' | 'pvVel' | 'hvVel' | 'whvp' | 'RHV' | 'CONF', number[]>> }
/** A Doppler slide: the vessel and spot it samples, the patient's parameters, the slide's flows and widths, and the record of its own state. */
export interface DopNote { probe: string; gate: string | null; params: unknown; D: number[]; Q: number[]; rec: RecPack }
/** A procedure's graph: the readings the live model gave 0.1 s apart after the change, as [seconds after, lower line, upper line]. */
export interface EvNote { pts: number[][] }
export interface NotesDeck {
  v: number; key: string; sig: string;
  /** by slide id */
  doppler: Record<string, DopNote>; beats: Record<string, RecPack>; ev: Record<string, EvNote>;
}

const fetched = new Map<string, NotesDeck>(), held = new Map<string, NotesDeck>(), loading = new Map<string, Promise<void>>();
const browser = typeof window !== 'undefined' && typeof fetch !== 'undefined';
const FETCH_MS = 15000;

/** Lays a parsed file in when it is the one for this engine and format (it is read only after `trustNotes` has matched it with the deck). */
export function setNotes(id: string, n: NotesDeck | null): boolean {
  held.delete(id);
  if (n && n.v === NOTES_VERSION && n.key === notesKey()) { fetched.set(id, n); return true; }
  fetched.delete(id);
  return false;
}

/** Fetches a deck's notes file once (bounded). Resolves, never rejects: a missing file only leaves those cards off the notes, as before. */
export function loadNotesDeck(id: string): Promise<void> {
  let p = loading.get(id);
  // (waited for at most FETCH_MS, never cut: a file that comes later is laid in for the next print; the same rule as the charts' file, store.ts loadBakedDeck)
  if (!p) { p = browser ? waitFor(fetchOnce(id), FETCH_MS) : Promise.resolve(); loading.set(id, p); }
  return p;
}
const fetching = new Map<string, Promise<void>>();
const fetchOnce = (id: string): Promise<void> => { let p = fetching.get(id); if (!p) { p = fetchDeck(id); fetching.set(id, p); } return p; };
/** The notes file, waited for until it is in or has failed (the printed notes wait for their cards; store.ts loadBakedDeckWhole). */
export const loadNotesDeckWhole = (id: string): Promise<void> => (browser ? fetchOnce(id) : Promise.resolve());
async function fetchDeck(id: string): Promise<void> {
  try {
    const env = (import.meta as { env?: { BASE_URL?: string } }).env;
    const r = await fetch(`${env?.BASE_URL ?? '/'}${notesFile(id)}`);
    if (r.ok) setNotes(id, (await r.json()) as NotesDeck);
  } catch { /* none: those cards stay off the paper */ }
}

function readDisk(id: string): void {
  try {
    const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown; env?: Record<string, string | undefined> } }).process;
    if (browser || fetched.has(id) || !proc?.getBuiltinModule || proc.env?.PPS_NO_BAKED) return;
    const fs = proc.getBuiltinModule('node:fs') as typeof import('node:fs');
    setNotes(id, JSON.parse(fs.readFileSync(new URL(`../../../../public/${notesFile(id)}`, import.meta.url), 'utf8')) as NotesDeck);
  } catch { /* none on disk */ }
}

/** Matches a deck's file with the deck as it now is (the words it was made from): equal, the notes read it; else the cards that need it stay off. */
export function trustNotes(deck: { id: string; slides: readonly unknown[] }): boolean {
  readDisk(deck.id);
  const n = fetched.get(deck.id);
  if (n && n.sig === deckSig(deck)) { held.set(deck.id, n); return true; }
  held.delete(deck.id);
  return false;
}
/** A trusted deck's notes data (null: none, or not for these words). */
export const notesOf = (id: string): NotesDeck | null => held.get(id) ?? null;

/** A recording as the engine's own samples (the time of each, and each channel the recording holds), for a feed of the notes' own. */
export function samplesOf(p: RecPack): Record<string, number[]> {
  const n = Object.values(p.ch).find((a) => a)?.length ?? 0, out: Record<string, number[]> = { t: Array.from({ length: n }, (_, i) => Math.round((p.t0 + i * p.dt) * 1e6) / 1e6) };
  for (const [k, a] of Object.entries(p.ch)) if (a) out[k] = a;
  return out;
}
