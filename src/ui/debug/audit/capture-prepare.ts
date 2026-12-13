// The page's side of the capture's prepare step (snapshot/prepare-deck.ts): a talk's states and the numbers its charts are worked out from, asked for and waited for before its first picture.
// The jobs are the cards' own: each is started with the key the card asks with, so the card that mounts for the picture, and the retake of a picture, find the work done (item 5, 13 Dec).
import { clock } from '../../../clock/frame.ts';
import { loadBuiltin, builtinDeck } from '../../../decks/registry.ts';
import { warmControls } from '../../talk/controls-run.ts';
import { copiedOf } from '../../../decks/hp/copied-of.ts';
import { ensureStates, useStates } from '../../../decks/hp/calc.ts';
import { bakedById, bakedResultsById } from '../../charts/baked/store.ts';
import { warmCurve } from '../../charts/curve/CurveCard.tsx';
import { menuWork } from '../../charts/menu/MenuCard.tsx';
import { ladderData } from '../../charts/ladder/data.ts';
import { engineRun as ladderRun } from '../../charts/ladder/LaddersCard.tsx';
import { cohortSeries } from '../../charts/small/data.ts';
import { engineRun as cohortRun } from '../../charts/small/AllPatientsCard.tsx';
import type { PrepareDeps, PrepJob } from '../../../debug/snapshot/prepare-deck.ts';
import type { CopiedSlide } from '../../../decks/hp/types.ts';
import type { Fp, SlideState } from '../../charts/curve/data.ts';
import type { CurveTool } from '../../charts/curve/frame.ts';
import type { LadderData } from '../../charts/ladder/data.ts';

type Rec = Record<string, unknown>;

/** The chart work of a talk's slides, from the states in now. A slide with no state of its own (a chain that failed) has no job: its card asks for it itself. */
export function jobsOf(id: string, only?: ReadonlySet<string>): PrepJob[] {
  const c = copiedOf(id), results = useStates.getState().results[id] ?? [];
  if (!c) return [];
  const slides = c.slides as CopiedSlide[];
  const fpOf = (sid: string): Fp | null => { const j = slides.findIndex((x) => x.id === sid); return (results[j]?.fp as Fp | undefined) ?? null; };
  const out: PrepJob[] = [];
  slides.forEach((cs, j) => {
    const tool = (cs.tool ?? {}) as Rec, key = `${id}/${cs.id}`, r = results[j];
    // (only the slides this run takes: ten picked slides worked out every chart of their talks, 3.3 s and the memory of the unused ones, 13 Dec run of eaf2ff76)
    if (only && !only.has(key)) return;
    // (as the data card gives it: a state that is only baked has no snapshot to sweep from, so the sweep waits for the live one, ToolCardBody)
    const state: SlideState | null = r?.fp && !(r as { baked?: boolean }).baked ? { fp: r.fp as Fp, params: r.params, base: r.base, snap: r.snap } : null;
    if (tool.kind === 'curve' || tool.kind === 'course') {
      const t: CurveTool = tool;
      out.push({ kind: tool.kind, name: cs.id, run: () => warmCurve(t, state, key, fpOf) });
    } else if (tool.kind === 'menu' && state) {
      const rows = Array.isArray(tool.rows) ? (tool.rows as string[]) : null;
      out.push({ kind: 'menu', name: cs.id, run: () => menuWork(JSON.stringify([key, rows ?? null]), rows, state) });
    }
    // (the slide's compare buttons and slider stops, worked out on the second engine from now, WITHOUT waiting: it works through the talk's slides while the pictures are taken, and a press finds
    //  its patient made, host-press.ts. Pressed first, a patient made from nothing was one 'sequence' on the live worker, 8.9 s for Budd-Chiari with the model's restore queued behind it)
    const deck = builtinDeck(id);
    if (deck && deck.slides[j]?.controls) out.push({ kind: 'buttons', name: cs.id, run: () => { void warmControls(deck, j); return null; } });
    if (cs.visual === 'ladders') out.push({ kind: 'ladders', name: cs.id, run: (): Promise<LadderData> => ladderData(cs, c, ladderRun) });
    if (cs.visual === 'allpatients') out.push({ kind: 'cohort', name: cs.id, run: () => cohortSeries(cs, c, cohortRun) });
  });
  return out;
}

/** The page's functions for `prepareDeck`. */
export const pagePrepare = (stop: () => boolean, only?: ReadonlySet<string>): PrepareDeps => ({
  now: () => clock.nowReal(),
  after: (ms, fn) => { const id = clock.afterReal(fn, ms, 'capture-prepare'); return () => { clock.cancel(id); }; },
  stop,
  load: async (id) => { const deck = await loadBuiltin(id); return !!deck && !!copiedOf(id); },
  progress: (id) => ({ slides: copiedOf(id)?.slides.length ?? 0, statesIn: (useStates.getState().results[id] ?? []).filter(Boolean).length }),
  baked: (id) => !!bakedById(id) || !!bakedResultsById(id),
  ensureStates: (id) => { const c = copiedOf(id); return c ? ensureStates(c) : Promise.resolve(); },
  failed: (id) => useStates.getState().failed[id] ?? '',
  jobs: (id) => jobsOf(id, only),
});
