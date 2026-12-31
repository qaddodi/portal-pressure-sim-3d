// The preload ladder: what a person opens a little after the first picture is read in, one rung at a time, each in its own quiet slot, so the first tap on it costs nothing visible. Nothing here is needed for
// the first picture; a rung that fails is left for its first use (the lazy retry, boot/lazy-retry.ts, tries it again then). The weld plan (the Lobule's 1.7 MB file) is the
// rung after the modules: it is not part of the first download.
//   rungs, in order:  the instrument modules (Doppler, Endoscopy, HVPG/IR, FibroScan, Profile, Trials: dock/lazy.ts LOADERS, evaluated, nothing mounted), a talk's own UI, a talk's charts (the tool card),
//                     the shared chart context, then the instruments' GL programs on it (boot/warm-programs.ts).
// A rung runs inside a slot the caller hands in (`slot(go)` calls go() when nobody is watching motion; the one background-work slot, clock/idle.ts: quietSlot) and never when the person asked the browser to save data (boot/data-saver.ts: Save-Data, a 2g link): those parts are then fetched on use and kept, as ever.
import { loadToolCard } from '../ui/talk/tool-card-load.ts';
import { loadStentPanel } from '../ui/action/stent/stent-load.ts';
import { loadDeckUi } from '../ui/shell/deck-ui-load.ts';
import { keepPart } from '../ui/patients/switching.ts';
import { need, LOADERS } from '../ui/tests/dock/lazy.ts';
import { sharedContext } from '../ui/charts/gl.ts';
import { PROGRAM_SETS, warmSet, type Prog } from './warm-programs.ts';
import { lowData } from './data-saver.ts';
import { spanAsync } from './spans.ts';
import { splashHeld } from './ready.ts';
import { weldBytes } from '../scene/lobule/weld-client.ts';
import { wantWelds } from '../scene/lobule/weld-want.ts';
import { fetchOrganLod, setOrganLod } from '../scene/organs/meshes.ts';
import type { BakedOrgans } from '../scene/organs/baked.ts';

import { clock } from '../clock/frame.ts';
import { whenQuietOnce } from '../clock/idle.ts';
import { stamp } from './timeline.ts';
import { fontsAhead } from './fonts-ahead.ts';

/** `load` (optional) fetches and reads in what `run` needs, and is awaited BEFORE the rung's slot (it touches no GL and builds nothing); `run` then does the rung's CPU or GL work inside the slot's own turn, with what `load` gave. */
export interface Rung { id: string; load?: () => Promise<unknown>; run: (loaded?: unknown) => unknown }
export type Slot = (go: () => void) => void;

/** The instruments in the order they are likely opened. Every key of LOADERS is here (tests/warm-ladder.test.ts), so a new instrument fails until it is added. */
export const MODULE_ORDER = ['doppler', 'endoscopy', 'hvpg', 'fibroscan', 'profile', 'trials', 'abdomen', 'kidney', 'graft'] as const satisfies readonly (keyof typeof LOADERS)[];

/** Resolves once the cover has lifted (never while the first picture is what a phone is working on: the weld file is a download, and it must not take the line from the figure). */
const afterCover = (): Promise<void> => new Promise((ok) => { const wait = (): void => { if (splashHeld()) clock.after(wait, COVER_RETRY_MS); else ok(); }; wait(); });

export const RUNGS: readonly Rung[] = [
  ...MODULE_ORDER.map((id): Rung => ({ id: `module:${id}`, run: () => need(id) })),   // (need(): shared with the tabs, so a tap during the rung waits on the same load)
  { id: 'module:stent', run: () => loadStentPanel() },   // (the TIPS, DIPS and custom shunt cards' editor: a chunk of its own, 25 Nov)
  { id: 'module:lumen-figure', run: () => import('../ui/action/panels.ts').then((m) => m.loadLumenFigure()) },   // (the vessel cards' cross-section under the Thrombus slider: a chunk of its own)
  { id: 'module:talk-ui', run: () => loadDeckUi() },   // (a talk's own UI: cards, wallet, presenter pill; a chunk of its own, 24 Nov)
  { id: 'module:talk', run: () => loadToolCard() },   // (a talk's charts)
  { id: 'module:keep', run: () => keepPart.load() },   // (the session a patient switch or Restart keeps for its Undo: patients/keep.ts)
  // (the Lobule's baked weld plan, 1.7 MB: read in here, after the cover, instead of at boot; the rung's run starts the Lobule's use of it, and the micro views' preparation
  // goes on from there. A page that saves data skips the whole
  // ladder and reads it when the Lobule is first asked for)
  { id: 'welds', load: async () => { await afterCover(); return weldBytes(); }, run: () => wantWelds() },
  // (the organs' late file: the fine level of those every fit draws coarse, the coarse level of the rest; read in here after the cover, organs/meshes.ts; the layers take it on arrival)
  { id: 'organs-lod', load: async () => { await afterCover(); return fetchOrganLod(); }, run: (b) => { const o = b as BakedOrgans | null; if (o) setOrganLod(o.lod, o.fine, o.raw); } },
  { id: 'programs:charts', run: () => { sharedContext(); } },   // (the one shared chart context, with the chart program)
  // (a program rung is two halves: the set's sources are read in before the slot, and every program is started inside it: the compile, and a driver's synchronous status read, are the slot's work, never a continuation of a fetch)
  ...PROGRAM_SETS.map((set): Rung => ({ id: `programs:${set.name}`, load: () => set.load(), run: (progs) => warmSet(set, undefined, progs as Prog[]) })),
];

/** Runs the rungs in order, one per slot, and returns the ids it ran. Stops at the first rung's turn that finds Save-Data on; a rung that throws or rejects does not stop the next. */
export async function runLadder(rungs: readonly Rung[] = RUNGS, slot: Slot = quietSlot, o: { lowData?: () => boolean; time?: <T>(id: string, fn: () => Promise<T>) => Promise<T> } = {}): Promise<string[]> {
  const saving = o.lowData ?? lowData, time = o.time ?? ((id, fn) => spanAsync(`ladder:${id}`, fn));
  const ran: string[] = [];
  for (const r of rungs) {
    if (saving()) break;
    let loaded: unknown;
    if (r.load) { try { loaded = await r.load(); } catch { continue; } }   // (read in before the slot: nothing here builds or compiles)
    await new Promise<void>((go) => slot(go));
    if (saving()) break;
    ran.push(r.id);
    try { await time(r.id, async () => { await r.run(loaded); }); } catch { /* left for its first use */ }
  }
  return ran;
}

/** The loading plan's one background slot (clock/idle.ts): a rung starts only when no hold is live and no finger is down, in a task of its own (an idle callback, or a MessageChannel task on Safari, never a blind timer).
 *  The wait limit is a starvation valve only: a rung is a module load, not about the picture, so after 20 s of unbroken motion it goes anyway. */
export const COVER_RETRY_MS = 500;
/** Never while the cover is up: the figure's first frame is what the person waits for, and a phone has one CPU to give it (a rung reading six instruments in and making a second WebGL context in the middle of the boot slowed the cover's lift: 22 Nov). */
export const quietSlot: Slot = (go) => { const wait = (): void => { if (splashHeld()) clock.after(wait, COVER_RETRY_MS); else whenQuietOnce(go, { tag: 'ladder', maxWaitMs: 20000 }); }; wait(); };

/** What the page starts a little after it loads: the preload ladder, and the page's faces read in once the cover is up
 *  (fonts-ahead.ts: a network read, so it does not wait for a quiet slot). Parts are injectable for the test. */
export function startWarm(o: { ladder?: () => Promise<unknown>; fonts?: () => Promise<unknown>; cover?: () => Promise<void> } = {}): Promise<unknown>[] {
  const cover = o.cover ?? afterCover, fonts = o.fonts ?? (() => fontsAhead());
  return [(o.ladder ?? runLadder)().then(() => stamp('instruments')), cover().then(() => fonts())];
}

export function warmLater(delayMs = 3000): void {
  if (typeof window === 'undefined') return;
  const go = () => clock.after(() => { void startWarm(); }, delayMs);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
