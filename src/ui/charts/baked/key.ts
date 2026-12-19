// The keys of the baked chart data (Plan 33). The file is made in node at build time from the pinned engine and the decks as they are; the page uses a file only when its key is the page's own key and a deck's entry only
// when the deck's words are the ones it was made from, so a re-synced engine or an edited deck can never serve numbers worked out for another one (a miss falls through to the live sweep as before).
import pinned from '../../../engine/PINNED.json' with { type: 'json' };
import { WAVE_SECS } from '../../talk/table-wave.ts';

/** FNV-1a over a string, two lanes, as a short hex word. */
export function fnv(s: string): string {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 0x85ebca6b) >>> 0; h2 ^= h2 >>> 13; }
  return `${h1.toString(16)}${h2.toString(16)}`;
}

/** What the numbers depend on besides the decks: the pinned engine (its commit and the hash of every file) and the format of the file. */
// (2: a summary table's Doppler traces, `waves`; 3: a summary table's own rows take the slide's `relax`; 4: a state whose hepatic vein is blocked carries `hvBlocked`, engine/hv-flag.ts
// 5: `results`, each slide's whole chain result with its snapshots, store.ts; 6: the engine's own hvpgValid, hvpgReason, hvpgCaveat and hvpgVein replace `hvBlocked`)
// (7: the treatment menu's dots, in `curves`, so the notes print them)
export const BAKE_VERSION = 7;
// The signature of the code the numbers are made by (scripts/chart-code-sig.mjs, 19 Dec review R7): the page has it from the build (vite's `define`), node (the bake, the tests) works it out from the same graph,
// so a changed curve, ladder or table function names other files without anyone bumping BAKE_VERSION.
declare const __CHART_CODE_SIG__: string | undefined;
const nodeCodeSig = async (): Promise<string> => {
  const spec = '../../../../scripts/chart-code-sig.mjs';   // (a variable address: the page's bundle never reaches for it)
  return ((await import(/* @vite-ignore */ spec)) as { chartCodeSig(): string }).chartCodeSig();
};
export const CODE_SIG: string = typeof __CHART_CODE_SIG__ === 'string' ? __CHART_CODE_SIG__ : await nodeCodeSig();
// (the engine's files, by hash, and not its commit: a re-pin to another commit with the same code, a merge landing on main, re-baked all 40 decks for nothing, about 8.5 minutes of a 10-minute deploy;
//  6 Dec. The files are what the numbers are made from; tests/bake-budget.test.ts)
export const engineKeyOf = (pin: { engine?: unknown; files: Record<string, string> }, code: string = CODE_SIG): string => fnv(JSON.stringify([BAKE_VERSION, pin.files, WAVE_SECS, code]));
export const engineKey = (): string => engineKeyOf(pinned);

const sigs = new WeakMap<object, string>();
/** A deck's signature: every slide as written (the steps, the tools, the cohorts, the rows). A deck whose words changed has another one. */
export function deckSig(deck: { slides: readonly unknown[] }): string {
  let s = sigs.get(deck);
  if (!s) { s = fnv(JSON.stringify(deck.slides)); sigs.set(deck, s); }
  return s;
}
