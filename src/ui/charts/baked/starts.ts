// The patients a talk's questions open on, worked out at build time (scripts/bake-starts.mjs).
// A question that opens a new patient (decks/hp/answer-hold.ts holdOf 'patient') shows that patient as it starts, with none of the slide's changes laid on:
// a preset (and its days), on the second engine, 1 to 10 seconds a patient and ten times that on a phone.
// Fifteen patients cover all 68 such slides of the 40 talks, so each talk's file holds only its own (a few tens of kB, fetched when the talk opens);
// the page reads a patient from it at once, and works one out live only where the file is missing or does not name it.
// The file's name carries the engine key (a new engine is a new file), and a patient is named by its preset and days, so it needs no match on the talk's words.
import { engineKey } from './key.ts';
import { decodeState, encodeState } from './store.ts';
import { clock } from '../../../clock/frame.ts';
import { forBuild } from '../../../pwa/for-build.ts';

/** A patient as it starts: the state the figure eases to, its parameters, the fingerprint its readings print, and (when asked for) its trail. */
export interface StartState { snap: unknown; params: unknown; fp?: unknown; trail?: unknown }
/** The file: the patients by key, each one's state as text (a typed array kept, store.ts). */
export interface BakedStarts { v: number; key: string; keys: string[]; states: string[] }
export const STARTS_VERSION = 1;

/** A start's name: its preset and its days, "csph|" for none. */
export const startKey = (preset: string, days?: number | null): string => `${preset}|${days ?? ''}`;
/** The step the engine makes a start with (the same one the page asks the second engine for). */
export const startStep = (preset: string, days?: number | null): { preset: string; presetDays?: number } => ({ preset, ...(days != null ? { presetDays: days } : {}) });

/** Where a talk's file is. */
export const startsFile = (deckId: string): string => `baked/starts-${engineKey()}-${deckId}.json`;

export function encodeStarts(entries: readonly (readonly [string, StartState])[]): BakedStarts {
  return { v: STARTS_VERSION, key: engineKey(), keys: entries.map(([k]) => k), states: entries.map(([, s]) => encodeState(s)) };
}
/** A start from a parsed file, or null where the file is for another engine or does not name it. */
export function startFrom(b: BakedStarts | null | undefined, key: string): StartState | null {
  if (!b || b.v !== STARTS_VERSION || b.key !== engineKey()) return null;
  const at = b.keys.indexOf(key), text = at >= 0 ? b.states[at] : undefined;
  return text ? decodeState<StartState>(text) : null;
}

const held = new Map<string, BakedStarts>();
const loading = new Map<string, Promise<void>>();
const browser = typeof window !== 'undefined' && typeof fetch !== 'undefined';
/** Fetches a talk's file once (never rejects: a missing or late file only means a start is worked out live). */
export function loadStarts(deckId: string): Promise<void> {
  let p = loading.get(deckId);
  if (!p) {
    p = !browser ? Promise.resolve() : (async () => {
      try {
        const env = (import.meta as { env?: { BASE_URL?: string } }).env;
        const r = await fetch(forBuild(`${env?.BASE_URL ?? '/'}${startsFile(deckId)}`));
        if (r.ok) held.set(deckId, (await r.json()) as BakedStarts);
      } catch { /* no file: the start is worked out live */ }
    })();
    loading.set(deckId, p);
  }
  return p;
}
/** Lays a parsed file in (a test, a script). */
export const holdStarts = (deckId: string, b: BakedStarts | null): void => { if (b) held.set(deckId, b); else held.delete(deckId); loading.set(deckId, Promise.resolve()); };
/** The patient as the talks' files have it (any talk's: the key is the patient's, not the talk's), or null. Waits for the files asked for so far, at most `waitMs` of real time. */
export async function bakedStart(key: string, waitMs = 1500): Promise<StartState | null> {
  const pending = [...loading.values()];
  if (pending.length) await new Promise<void>((done) => { const t = clock.afterReal(() => done(), waitMs); void Promise.all(pending).finally(() => { clock.cancel(t); done(); }); });
  for (const b of held.values()) { const s = startFrom(b, key); if (s) return s; }
  return null;
}
export const forgetStarts = (): void => { held.clear(); loading.clear(); };
