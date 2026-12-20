// Starts the engine for the app: the worker, the first patient, the clock hand-over.
import { EngineClient, linkPage, type WorkerLike } from './client.ts';
import { sanitizeParams } from './hales/portal/scenario.js';
import { adoptFrame, patient, resetParamsRev, setCrashed, setParams, setPresetId, setStalled } from './store.ts';
import { clock } from '../clock/frame.ts';
import { enginePool } from './pool.ts';
import type { FromWorker, ToWorker } from './hales/host/protocol.d.ts';

export const START_PRESET = 'healthy';   // the patient a first run opens on, as the 2D app's store (presetId: 'healthy'); a ?preset= link or a saved share opens another after it

let client: EngineClient | null = null;
export const engine = (): EngineClient => { if (!client) throw new Error('engine not started'); return client; };

/** Messages sent before the first patient is in (a talk opened by a link while the worker still boots): held here and sent, in order, the moment the boot has loaded
 *  its patient. A send that was dropped instead left the figure on the wrong patient under the slide, because the caller had already marked the morph as done (review 3 Dec, CH-17).
 *  Capped: past `EARLY_MAX` the oldest goes (only the newest state matters for a morph or a lapse). */
export const EARLY_MAX = 64;
const early: ToWorker[] = [];
let up = false;
/** Send to the engine now, or as soon as it is up. The one way a fire-and-forget message is sent where the engine may not be up yet (no `try { engine().send } catch {}`). */
export function sendEngine(m: ToWorker): void {
  if (up && client) { client.send(m); return; }
  early.push(m);
  if (early.length > EARLY_MAX) early.shift();
}
/** (tests) how many messages wait for the boot */
export const earlyCount = (): number => early.length;
/** (tests) the messages that wait for the boot, oldest first */
export const earlyPeek = (): readonly ToWorker[] => early.slice();

// ---- the traces switch -------------------------------------------------------------------------------------------------------------------------------------------------------------
// A trace that scrolls (the Doppler, the vitals strip, a slide's beat card, the Chart's live end, a procedure graph's run) wants a frame at every 95 ms check, moved or not, so the samples between reach it
// smoothly. Nothing else does: a settled patient on a still page posts the once-a-second heartbeat only (worker-core.js). The worker keeps frames coming until a page says otherwise (`traces`), and
// for 16 Dec 2026 the page never said, so a patient at rest sent 10 frames a second for ever: each one a store update, 41 selectors, the lens recompute, two texture uploads and a redraw (review 16 Dec, PERF-01).
// So the page says: traces are off until something that scrolls holds them on, and off again when the last of them lets go. One counter, here; each holder names itself (the tag is for ?perf and the test).
const tracesHeld = new Map<string, number>();
/** Who holds the traces on now (tags, with a count each). */
export const tracesHolders = (): ReadonlyMap<string, number> => tracesHeld;
const tracesWanted = (): boolean => tracesHeld.size > 0;
/** An instrument that reads the model's samples as they scroll asks for frames at every check while it is on screen. Returns the release, which is safe to call twice. */
export function holdTraces(tag: string): () => void {
  const was = tracesWanted();
  tracesHeld.set(tag, (tracesHeld.get(tag) ?? 0) + 1);
  if (!was && client) client.send({ type: 'traces', on: true });
  let live = true;
  return () => {
    if (!live) return;
    live = false;
    const n = (tracesHeld.get(tag) ?? 1) - 1;
    if (n > 0) tracesHeld.set(tag, n); else tracesHeld.delete(tag);
    if (!tracesWanted() && client) client.send({ type: 'traces', on: false });
  };
}

/** How the page puts the patient its labels name back into the worker, after a switch the stall gave up on was loaded late (client.ts putBack). The patients module sets it; none set means it cannot be put back. */
let putBack: (() => Promise<boolean>) | null = null;
export const onForeignPatient = (fn: (() => Promise<boolean>) | null): void => { putBack = fn; };

/** How long the first patient may take before the boot gives up on a worker that never answers (a blocked or stalled worker file). Long, so a slow first load still gets its worker. */
export const BOOT_WAIT_MS = 30000;
const crashed = (message: string) => setCrashed(message);

/** Start the engine. `worker` is injectable for tests; the app passes nothing and gets the real worker. A worker that cannot be made, fails, or never answers within `waitMs`
 *  rejects and leaves the status 'crashed' with the reason: the boot never waits for ever (main.tsx then shows the reason with Reload). */
export async function bootEngine(worker?: WorkerLike, preset = START_PRESET, waitMs = BOOT_WAIT_MS, stallMs?: number): Promise<EngineClient> {
  if (!worker) {
    try { worker = enginePool.live(); }
    catch (e) { crashed((e as Error).message); throw e; }
  }
  up = false;
  let loaded = false;   // (frames of the default patient, posted before the first patient is loaded, are never adopted)
  client = new EngineClient(worker, {
    // (a frame that arrives while a patient switch is asked and not answered was built for the patient being left: its parameters are not adopted, store.ts adoptFrame)
    // (a `foreign` frame was built for a patient the page turned down, while it puts its own back: nothing of it is taken in, the paint is still acknowledged so the worker is never held)
    onFrame: (f, foreign) => { if (!loaded) return; if (foreign) { link?.framed(); return; } adoptFrame(f, mine.switching); clock.invalidate('engine-frame'); link?.framed(); },
    onCrash: crashed,
    stallMs,
    after: (fn, ms) => { const id = clock.afterReal(fn, ms, 'engine-stall'); return () => clock.cancel(id); },
    onStall: (stalled) => setStalled(stalled),
    onForeignPatient: () => (putBack ? putBack() : Promise.resolve(false)),
  });
  const mine = client;
  // (the page tells the engine when it is hidden and when it has painted: page-link.ts)
  const link = typeof document !== 'undefined' && typeof window !== 'undefined'
    ? linkPage((m) => mine.send(m), document, window, (fn) => { const off = clock.on('tags', () => { off(); fn(); }, 1e6, { name: 'boot' }); })
    : null;
  const late = clock.afterReal(() => mine.crash('The simulation did not answer. Check the connection, then reload.'), waitMs);
  resetParamsRev();   // (a new host counts its setParams from 0)
  client.send({ type: 'init' });
  client.send({ type: 'traces', on: tracesWanted() });   // (a new host starts with traces on, and a holder from before a restart is still holding)
  const [loadedPreset, healthy] = await Promise.all([
    client.request<Extract<FromWorker, { type: 'presetLoaded' }>>({ type: 'preset', id: preset }),
    client.request<{ type: 'healthy'; reqId: number; P: number[]; Q: number[]; metrics: { ascites?: { hepLymph?: number }; hepLymph?: number; vitals?: { ra?: number } } & Record<string, unknown> }>({ type: 'healthyProfile' }),
  ]).finally(() => clock.cancel(late));
  setParams(sanitizeParams(loadedPreset.params));
  const bar: Record<string, number> = {};
  for (const k of ['pv', 'whvp', 'fhvp', 'ivc', 'ra']) { const v = k === 'ra' ? healthy.metrics.vitals?.ra ?? healthy.metrics.ra : healthy.metrics[k]; if (typeof v === 'number' && Number.isFinite(v)) bar[k] = v; }
  patient.reference = { P: healthy.P, Q: healthy.Q, hepLymph: healthy.metrics.ascites?.hepLymph ?? healthy.metrics.hepLymph, bar };
  loaded = true;
  setPresetId(preset);
  up = true;
  for (const m of early.splice(0)) client.send(m);
  return client;
}
