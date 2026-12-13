// Starts the engine for the app: the worker, the first patient, the clock hand-over.
import { EngineClient, linkPage, type WorkerLike } from './client.ts';
import { sanitizeParams } from './hales/portal/scenario.js';
import { adoptFrame, patient, resetParamsRev, setParams, useEngine } from './store.ts';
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

/** How long the first patient may take before the boot gives up on a worker that never answers (a blocked or stalled worker file). Long, so a slow first load still gets its worker. */
export const BOOT_WAIT_MS = 30000;
const crashed = (message: string) => useEngine.setState({ status: 'crashed', crash: message });

/** Start the engine. `worker` is injectable for tests; the app passes nothing and gets the real worker. A worker that cannot be made, fails, or never answers within `waitMs`
 *  rejects and leaves the status 'crashed' with the reason: the boot never waits for ever (main.tsx then shows the reason with Reload). */
export async function bootEngine(worker?: WorkerLike, preset = START_PRESET, waitMs = BOOT_WAIT_MS): Promise<EngineClient> {
  if (!worker) {
    try { worker = enginePool.live(); }
    catch (e) { crashed((e as Error).message); throw e; }
  }
  up = false;
  let loaded = false;   // (frames of the default patient, posted before the first patient is loaded, are never adopted)
  client = new EngineClient(worker, {
    // (a frame that arrives while a patient switch is asked and not answered was built for the patient being left: its parameters are not adopted, store.ts adoptFrame)
    onFrame: (f) => { if (!loaded) return; adoptFrame(f, mine.switching); clock.invalidate('engine-frame'); link?.framed(); },
    onCrash: crashed,
    after: (fn, ms) => { const id = clock.afterReal(fn, ms, 'engine-stall'); return () => clock.cancel(id); },
    onStall: (stalled) => useEngine.setState({ stalled }),
  });
  const mine = client;
  // (the page tells the engine when it is hidden and when it has painted: page-link.ts)
  const link = typeof document !== 'undefined' && typeof window !== 'undefined'
    ? linkPage((m) => mine.send(m), document, window, (fn) => { const off = clock.on('tags', () => { off(); fn(); }, 1e6, { name: 'boot' }); })
    : null;
  const late = clock.afterReal(() => mine.crash('The simulation did not answer. Check the connection, then reload.'), waitMs);
  resetParamsRev();   // (a new host counts its setParams from 0)
  client.send({ type: 'init' });
  const [loadedPreset, healthy] = await Promise.all([
    client.request<Extract<FromWorker, { type: 'presetLoaded' }>>({ type: 'preset', id: preset }),
    client.request<{ type: 'healthy'; reqId: number; P: number[]; Q: number[]; metrics: { ascites?: { hepLymph?: number }; hepLymph?: number; vitals?: { ra?: number } } & Record<string, unknown> }>({ type: 'healthyProfile' }),
  ]).finally(() => clock.cancel(late));
  setParams(sanitizeParams(loadedPreset.params));
  const bar: Record<string, number> = {};
  for (const k of ['pv', 'whvp', 'fhvp', 'ivc', 'ra']) { const v = k === 'ra' ? healthy.metrics.vitals?.ra ?? healthy.metrics.ra : healthy.metrics[k]; if (typeof v === 'number' && Number.isFinite(v)) bar[k] = v; }
  patient.reference = { P: healthy.P, Q: healthy.Q, hepLymph: healthy.metrics.ascites?.hepLymph ?? healthy.metrics.hepLymph, bar };
  loaded = true;
  useEngine.setState({ presetId: preset });
  up = true;
  for (const m of early.splice(0)) client.send(m);
  return client;
}
