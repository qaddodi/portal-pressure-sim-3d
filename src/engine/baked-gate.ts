// Which engine messages wait for the baked patients file (worker.ts). Before 10 Dec every message from the first 'preset' on queued behind the file, so the healthy patient that
// every visit opens with (never in the bake: it is the resting engine itself) waited for a fetch it does not use, under the splash (audit 10 Dec, 1.4.3). Now the file is fetched
// at the first preset, and only a preset the build bakes (one with years of disease, asked with no days of its own: bake-patients.mjs, worker-core.js keptKey) waits for it.
// Once one message waits, every later one queues behind it, so the engine still sees them in the order they came.

type Msg = { type?: unknown; id?: unknown; days?: unknown; ids?: unknown; steps?: unknown } | null | undefined;
/** Whether the worker restores this message from the baked file: a preset with years of disease and no days of its own (a live load), a deck's chain with such a preset as one of its steps
 *  without days of its own, or a presetMetrics read of one (hales-engine PR 103: the chain and presetMetrics restore a baked patient too, they used to simulate it again, 7 to 10 s each for
 *  the three heaviest). `presetDays` is the preset's own days (PRESETS). */
export function readsBaked(msg: Msg, presetDays: (id: string) => number): boolean {
  const baked = (id: unknown): boolean => typeof id === 'string' && presetDays(id) > 0;
  if (msg?.type === 'preset') return baked(msg.id) && msg.days == null;
  if (msg?.type === 'sequence') return Array.isArray(msg.steps) && msg.steps.some((st: { preset?: unknown; presetDays?: unknown } | null) => !!st && baked(st.preset) && st.presetDays == null);
  if (msg?.type === 'presetMetrics') return Array.isArray(msg.ids) && msg.ids.some(baked);
  return false;
}

/** The worker's message router: `handle` runs a message, `fetchBaked` reads the file once (never throws). */
export function bakedGate<M>(handle: (m: M) => unknown, fetchBaked: () => Promise<void>, needs: (m: M) => boolean, starts: (m: M) => boolean) {
  let file: Promise<void> | null = null, loaded = false, tail: Promise<void> | null = null;
  return (m: M): void => {
    if (!file && starts(m)) file = fetchBaked().then(() => { loaded = true; });
    if (tail) { const t: Promise<void> = tail.then(() => { void handle(m); }); tail = t; void t.then(() => { if (tail === t) tail = null; }); return; }
    if (file && !loaded && needs(m)) { const t: Promise<void> = file.then(() => { void handle(m); }); tail = t; void t.then(() => { if (tail === t) tail = null; }); return; }
    void handle(m);
  };
}
