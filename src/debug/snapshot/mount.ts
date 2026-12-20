// Mounts `window.__snapshot` (docs/snapshot.md). Called once from main.tsx behind `DEBUG && isPreview() && ?capture&snapshot`; never in the live build. Exactly one coordinator per page.
import { flagOn, flagValue } from '../../ui/debug/flags.ts';
import { clock } from '../../clock/frame.ts';
import { useEngine } from '../../engine/index.ts';
import { createCoordinator } from './coordinator.ts';
import { createAppHost } from './host.ts';
import { traceLines, watchContext, beginPicture, endPicture, deadlineNow } from './host-lib.ts';
import { checkAny } from './targets.ts';
import { SnapshotError, type SnapshotApi } from './types.ts';
import { lookCapture } from '../../scene/gl/look-hook.ts';
import { loadBuiltin } from '../../decks/registry.ts';
import { startTalk } from '../../ui/shell/talk.ts';
import { talkId } from '../../state/deck.ts';
import { loadDeckUi } from '../../ui/shell/deck-ui-load.ts';
import { loadToolCard } from '../../ui/talk/tool-card-load.ts';
import { cel, sceneApi } from '../../scene/api.ts';
import { slotState, slotStats } from '../../clock/idle.ts';

/** How long page start waits for the lobule and the sinusoid to be made, ms of real time (about 60 s cold on a software renderer). */
const MICRO_WARM_MS = 120000;

/**
 * Every face the page declares, loaded now. A face is read in only when text first uses it: the Lobule's first visit loaded JetBrains Mono while it was photographed,
 * and the label layer's answer to a loaded face is a draw (16 Dec: "the figure drew 1 more time while it was photographed (asked by: labels-fonts +1)", on the base too).
 */
const loadFaces = (): Promise<unknown> => {
  if (!document.fonts) return Promise.resolve();
  return Promise.all([...document.fonts].map((f) => f.load().catch(() => undefined))).then(() => document.fonts.ready);
};


/** Modes that own the page's state or its frame: a snapshot beside any of them would be two coordinators. */

export const CONFLICTS = ['layout', 'audit', 'stress', 'look', 'sweep', 'promotion', 'debug', 'gallery', 'check', 'req'] as const;

/** (`?look=dark` is the capture address's own look; only a bare `?look` is the look board, entry.ts) */
/** The next frame of the page's clock (its tags step), or `capMs` of real time: whichever is first. A wait that wakes on the work it waits for, not on a timer of its own. */
const nextFrame = (capMs: number): Promise<void> => new Promise<void>((ok) => {
  let done = false;
  const go = (): void => { if (done) return; done = true; off(); clock.cancel(timer); ok(); };
  const off = clock.on('tags', go, 100, { name: 'snapshot-warm' });
  const timer = clock.afterReal(go, capMs, 'snapshot-warm');
});

export function conflictsOf(search: string): string[] { return CONFLICTS.filter((id) => (id === 'look' ? flagValue(id, search) === '' : flagOn(id, search))); }

/** The page is ready for a first request: the engine is up, the splash is gone and the figure has drawn. */
function ready(): Promise<void> {
  return new Promise((ok) => {
    const off = clock.on('tags', () => {
      if (useEngine.getState().status === 'ready' && useEngine.getState().frames > 0 && lookCapture.draws > 0 && document.documentElement.dataset.boot !== 'wait') { off(); ok(); }
    }, 99, { name: 'snapshot-ready' });
    clock.invalidate('snapshot-ready');
  });
}

let mounted = false;
export function mountSnapshot(search: string): void {
  const w = window as Window & { __snapshot?: SnapshotApi };
  const bad = conflictsOf(search);
  if (bad.length) { console.error(`[snapshot] not mounted: ?${bad.join(', ?')} owns this page too`); return; }
  if (mounted || w.__snapshot) { console.error('[snapshot] one coordinator per page'); return; }
  mounted = true;
  // (the runner's page is seen by nobody: a slide lands directly, camera and names in their final state at once, the same as the audit's capture behind its curtain;
  //  `&paced` keeps the app's own glides and fades, to see a slide arrive as a person does)
  w.__snapshot = createSnapshotApi({ direct: !/[?&]paced\b/.test(search) });
}

/** The snapshot API of this page: the coordinator over the app's own host. `mountSnapshot` puts it on `window`; the audit's capture (ui/debug/audit/capture-fast.ts) holds one itself
 *  and takes its pictures from the page it runs in, so a person's own browser uses the same prepare, commit and check as the runner. One per page that owns its state. */
export function createSnapshotApi(o: { liveDraw?: boolean; direct?: boolean; stableQuiet?: boolean } = {}): SnapshotApi {
  watchContext();
  const co = createCoordinator(createAppHost(o));
  return {
    ready: ready(),
    async prepare(target) {
      // (output ids are unique per run, which the runner checks over the whole list before a browser starts; a warm page takes the same id again for a retake)
      return co.prepare(checkAny(target));
    },
    again: (ticket, step) => co.again(ticket, step),
    act: (ticket, step) => co.act(ticket, step),
    verify: (ticket) => co.verify(ticket),
    release: (ticket) => { co.release(ticket); },
    facts: () => co.facts(),
    trace: traceLines,
    beginPicture, endPicture, waits: () => deadlineNow().waits(),
    // (every chunk a first talk waits on, fetched once here: the talk's words, the talk's own UI, its charts' card and the case runner the reset reads; each was a slide's cold fetch before)
    /** Every face the page declares, read in (the runner calls it at page start for every set: `warm` does it beside the talks, and a set with no slide never called that). */
    faces: () => loadFaces(),
    async warm(decks, open, slides) {
      const w0 = clock.nowReal();
      // (every face the page declares, read in now: a face first used by a slide's words began loading after the draw, 12 Dec, and the shot was refused. Read beside the chunks, not after
      //  them: the two share no work, and the run's start waited for the sum of both)
      const faces = loadFaces();
      const [read] = await Promise.all([Promise.all(decks.map((d) => loadBuiltin(d))), loadDeckUi(), loadToolCard(), import('../../ui/patients/index.ts'), faces]);
      const w1 = clock.nowReal();
      // (no talk's patient states are started here: the second engine runs one request at a time, so a prestart of every picked talk queued a slide's own patient (patientStart,
      //  answer-hold.ts) behind them, HVPG 14 waited 6 s for it on the 12 Dec iPhone run. Every talk's states are baked at build time, also a short phone's cut.)
      // (the run's first talk opened here, at its start: its first open, the cover, the talk's own UI mounting and its patient, was 1.2 s of the first slide's own time)
      const openFirst = async (): Promise<number> => {
        const o0 = clock.nowReal();
        if (!(open && startTalk(open, 0))) return 0;
        const t0 = clock.nowReal();
        const up = (): boolean => talkId() === open && !!document.querySelector('.dk-card[data-phase="in"]') && !document.documentElement.classList.contains('pz-covered');
        while (!up() && clock.nowReal() - t0 < 90000) await nextFrame(50);
        return clock.nowReal() - o0;
      };
      // (a talk with a dive makes the lobule and the sinusoid from its start, in the page's background slot (scene-link.ts microAhead). A slide parks that slot (host.ts), so the
      //  first lobule slide made all of it in its own time: NCPH 2 ran 6.8 s to its deadline on dive-ready, its names and the lobule's captions, 12 Dec run 45. Made here, at page start)
      // (only the views of the slides this run takes: a batch of ten slides warmed the lobule and the sinusoid for every slide of its talks, and waited for it)
      const views = new Set(read.flatMap((d) => d?.slides.filter((sl) => !slides || slides.has(`${d.id}/${sl.id}`)).map((sl) => sl.scene?.view) ?? []));
      const makeLobule = async (): Promise<{ said: string; ms: number }> => {
        if (!(views.has('lobule') || views.has('sinusoid'))) return { said: '', ms: 0 };
        const t0 = clock.nowReal(), ready = (): boolean => (views.has('sinusoid') ? cel.microPrimedNow : cel.primedFor('lobule'));
        // (asked again and again: the making stands down while a worker answers (the weld plan, the cells, the ink) and comes back unrushed, and an unrushed job waits behind any
        //  clock hold; at page start it stood at "lobule vessels" for the whole 120 s, 12 Dec run 47)
        let early = '';
        // (where the making spends its time, by the stage the scene names: each time the stage changes the one before is closed with the real ms it stood. The wait wakes on the page's next frame,
        //  50 ms at the longest, not on a 100 ms timer of its own: a job that stood down for a worker (the plate, the cells, the ink, the weld plan) is asked again when that worker has answered,
        //  not up to 100 ms later. 3.6 s of the 13 Dec run of e97a66f2 was this wait with nothing said of what it was for)
        const stages: string[] = [];
        let stage = '', stageAt = t0;
        const close = (): void => { const ms = Math.round(clock.nowReal() - stageAt); if (ms >= 5) stages.push(`${stage || 'start'} ${ms}`); stageAt = clock.nowReal(); };
        while (!ready() && clock.nowReal() - t0 < MICRO_WARM_MS) {
          sceneApi.prepareMicro();
          await nextFrame(50);
          const now = cel.microWhat.replace(/, most in .*/, '');
          if (now !== stage) { close(); stage = now; }
          if (!early && clock.nowReal() - t0 > 2000) early = `; at 2 s: ${cel.microWhat}, ${slotState()}`;
        }
        // (the lobule's pictures go up to the GPU in bands, a few ms of every frame, once it stands (lobule3d.ts stepAway). A lobule slide's first picture then waited two 400 ms sleeps for them,
        //  on the iPhone (Lobule 16, dfe28ea1) and on software GL (Lobule 8, 13 Dec headless). Seen going up now, they are let finish here, in the opening, at most 3 s)
        const going = (): boolean => cel.movingSystems.includes('micro') && cel.microWhy.split('+').includes('away');
        if (ready() && going()) {
          stage = 'lobule pictures going up'; stageAt = clock.nowReal();
          while (going() && clock.nowReal() - stageAt < 3000) { sceneApi.prepareMicro(); await nextFrame(50); }
        }
        close();
        const work = slotStats().find((x) => x.tag === 'micro');
        const profile = ` [stages (ms): ${stages.join(', ')}; the job's own work ${work ? Math.round(work.totalMs) : '?'} ms in ${work ? work.slices : '?'} slices]`;
        // (the micro job's own count when it is not done: slices run, steps, work, and the holds it last waited behind, so a stall names itself)
        const st = slotStats().find((x) => x.tag === 'micro');
        const by = st?.parkedBy?.length ? `, last held by ${st.parkedBy.join(', ')}` : '';
        const job = st ? `; its job: ${st.slices} slices, ${st.steps} steps, ${Math.round(st.totalMs)} ms of work, ${st.done ? 'done' : 'not done'}${by}` : '; no job';
        // (and every other unfinished job of the slot: the slot runs the first open job of its list, so a long one ahead of the lobule's is named here)
        const others = slotStats().filter((x) => !x.done && x.tag !== 'micro').map((x) => `${x.tag} ${x.slices}/${Math.round(x.totalMs)} ms`).join(', ');
        const slot = ready() ? '' : `; the slot: ${slotState()}`;
        const why = `${cel.microWhat || 'not started'}${job}; others not done: ${others || 'none'}${slot}${early}`;
        const took = clock.nowReal() - t0;
        return { said: `${ready() ? 'lobule made' : `lobule still being made (${why})`} in ${Math.round(took)} ms${profile}`, ms: took };
      };
      // (the two share no work: the lobule is made while the first talk opens, not after it. In the 13 Dec run of e97a66f2 the talk took 1.3 s and the lobule 3.6 s,
      //  one after the other)
      const [talkMs, made] = await Promise.all([openFirst(), makeLobule()]);
      const said = made.said;
      // (the figure is drawn only by a request's commit from here: an idle page drew once just as the first request began, 0.45 s of it on a software renderer, 12 Dec)
      clock.setDrawing(false);
      const laps = `chunks and fonts ${Math.round(w1 - w0)} ms, then the first talk ${Math.round(talkMs)} ms beside the lobule ${Math.round(made.ms)} ms, all ${Math.round(clock.nowReal() - w0)} ms`;
      return said ? `${laps}; ${said}` : laps;
    },
    stats: () => {
      const c = clock.stats();
      return { ...co.stats(), clock: { framesDrawn: c.framesDrawn, figureDraws: c.figureDraws, domFrames: c.domFrames, holds: c.holds.map(String), timers: c.timers.length } };
    },
  };
}
void SnapshotError;
