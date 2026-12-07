// The simulation worker's entry: the host (worker-core.js, copied by scripts/sync-engine.mjs) runs the engine; this file only wires it to the thread.
// It also hands the host the patients the build baked (scripts/bake-patients.mjs, public/patients/baked.json): the first 'preset' message waits for the file (a cached
// fetch; the address carries the bake's signature, VITE_PATIENTS, so a file from another build is never read), then loads a cirrhotic patient as a restore instead of 540
// days of disease. No signature, a failed fetch or a bad file: nothing baked, and every patient is loaded the slow way, as before. Messages that arrive while the file is
// awaited queue behind it, in order.
import { createCore } from './hales/host/worker-core.js';
import { bakedPatientsUrl } from './baked-url.ts';

const baked = new Map<string, unknown>();
const core = createCore((msg: unknown, transfer?: Transferable[]) => self.postMessage(msg, transfer ?? []), { baked });

const env = (import.meta as unknown as { env?: { VITE_PATIENTS?: string } }).env;
/** Reads the baked patients into `baked`; never throws. */
async function readBaked(): Promise<void> {
  const url = bakedPatientsUrl(self.location.href, env?.VITE_PATIENTS);
  if (!url) return;
  try {
    const r = await fetch(url);
    if (!r.ok) return;
    for (const [k, snap] of (await r.json()) as [string, unknown][]) baked.set(k, snap);
  } catch { /* the slow way */ }
}

let asked = false, gate: Promise<void> | null = null;
self.onmessage = (e: MessageEvent) => {
  if (!asked && e.data?.type === 'preset') { asked = true; gate = readBaked().then(() => { gate = null; }); }
  if (gate) void gate.then(() => core.handle(e.data));   // (queued behind the file, in the order they came: a promise runs its callbacks in order)
  else void core.handle(e.data);
};
