// The simulation worker's entry: the host (worker-core.js, copied by scripts/sync-engine.mjs) runs the engine; this file only wires it to the thread.
// It also hands the host the patients the build baked (scripts/bake-patients.mjs, public/patients/baked.json): the first baked 'preset' waits for the file (baked-gate.ts; a cached
// fetch; the address carries the bake's signature, VITE_PATIENTS, so a file from another build is never read), then loads a cirrhotic patient as a restore instead of 540
// days of disease. No signature, a failed fetch or a bad file: nothing baked, and every patient is loaded the slow way, as before. Messages that arrive while the file is
// awaited queue behind it, in order.
import { createCore } from './hales/host/worker-core.js';
import { slideReadings } from './slide-readings.ts';
import { handRest } from './rest.ts';
import { bakedPatientsUrl } from './baked-url.ts';
import { PRESETS } from './hales/portal/scenario.js';
import { bakedGate, readsBaked } from './baked-gate.ts';

const baked = new Map<string, unknown>();
handRest();   // (the healthy rest the host would run for 40 s at its start is baked: engine/rest.ts)
const complete = slideReadings();
const core = createCore((msg: unknown, transfer?: Transferable[]) => {
  complete(msg);
  self.postMessage(msg, transfer ?? []);
}, { baked });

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

// (only a preset the build bakes waits for the file; the healthy patient every visit opens with does not: baked-gate.ts)
const presetDays = (id: string): number => PRESETS.find((p: { id: string; days?: number }) => p.id === id)?.days ?? 0;
const route = bakedGate<Parameters<typeof core.handle>[0]>((m) => core.handle(m), readBaked, (m) => readsBaked(m, presetDays), (m) => m?.type === 'preset' || readsBaked(m, presetDays));   // (a second engine's first message is a deck's chain, not a preset: it starts the fetch too)
self.onmessage = (e: MessageEvent) => { route(e.data); };
