// The walk of tests/first-open-spikes.test.ts, run in a process of its own so each measurement is a cold one (a first open can be timed once a process:
// what it makes stays made). Run alone it prints its result as JSON: node tests/first-open-walk.ts <frame budget ms> <background step budget ms>
// With a mode it is also the walk of tests/frame-cost-walk.test.ts (spike plan, 10 Dec, guard G1): node tests/first-open-walk.ts <budget> <step budget> ahead|race <preset states file>.
// Then, after the opens, it walks every patient in every view and every lens, and EVERY frame of the walk is handed to the same budget ledger ?perf keeps on the phone (clock/ledger.ts,
// each cap halved for node), so the walk reports every part of a frame over its budget by name, not one check per known spike. `ahead` lets the background make what it makes ahead
// first; `race` does not (a person who opens a thing before the background reached it: the in-frame fallback of scene/prepare.ts).
import { readFileSync } from 'node:fs';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

const { setOrganData } = await import('../src/scene/organs/meshes.ts');
const { setArtData } = await import('../src/scene/organs/organ-art.ts');
{
  const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));
}
const { CelScene } = await import('../src/scene/scene.ts');
const { useProbes } = await import('../src/scene/devices/probes/state.ts');
const { route3d } = await import('../src/scene/procedures/route3d.ts');
const { ROUTE_KINDS } = await import('../src/scene/procedures/route.ts');
const { prepareAhead, prepareStep, preparePending } = await import('../src/scene/prepare.ts');
const prepareMod = await import('../src/scene/prepare.ts');
const { PROCS, MEASURES, GRAFTS, ENDO, PLUGS } = await import('../src/scene/procedures/kit/proc-anim.js');
const { fixedSource } = await import('../src/scene/model-source.ts');
const { presetState } = await import('./b4-presets.ts');
const { createLedger } = await import('../src/clock/ledger.ts');
const { NODE_SPEEDUP } = await import('../src/clock/budget.ts');
const { LENS_IDS } = await import('../src/scene/lenses/model.ts');
const { walkLoad } = await import('./walk-load.ts');
const H = await import('../src/scene/lobule/hepatocytes.ts');
const F = await import('../src/scene/lobule/ink-fill.ts');
const { buildLobule } = await import('../src/scene/lobule/geometry.ts');
type PresetStateT = Awaited<ReturnType<typeof presetState>>;
type LedgerEntryT = ReturnType<ReturnType<typeof createLedger>['rows']>[number];

// (a garbage collection inside a frame is the machine's, not the figure's: one is run before each open, so the walk times the figure's own work)
setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;
/**
 * The Lobule's workers, stood in for as the page sees them (node has no Worker): each answers a turn of the event loop later, its work done off the frame, as a phone's worker does.
 * Without them the page fallback builds the cell plate's morph and colours the vessels inside a frame, a 1.1 s frame no phone has (lobule thread, 11 Dec: cell-worker.ts and
 * ink-worker.ts are what these mirror; tests/cell-worker.test.ts, tests/lobule-ink-worker.test.ts).
 */
function standInWorkers(): void {
  H.cellWorkers.make = () => {
    const w: import('../src/scene/lobule/hepatocytes.ts').CellWorkerLike = {
      onmessage: null, onerror: null, terminate() {},
      postMessage() {
        setImmediate(() => {
          const box: { data?: import('../src/scene/lobule/hepatocytes.ts').CellData } = {};
          const g = H.cellDataSteps(buildLobule(), box, true);
          while (!g.next().done) { /* (the worker's own thread: the whole build) */ }
          w.onmessage?.({ data: { data: box.data } } as MessageEvent);
        });
      },
    };
    return w;
  };
  F.inkWorkers.make = () => {
    let parts: import('../src/scene/lobule/ink-fill.ts').InkPart[] = [], id = -1;
    const w: import('../src/scene/lobule/ink-fill.ts').InkWorkerLike = {
      onmessage: null, onerror: null, terminate() {},
      postMessage(m: unknown) {
        const a = structuredClone(m) as import('../src/scene/lobule/ink-fill.ts').InkAsk;
        if (a.type === 'parts') { parts = a.parts; id = a.id; return; }
        setImmediate(() => w.onmessage?.({ data: { id: a.id, seq: a.seq, cols: a.id === id ? F.fillAll(parts, a.lut) : null } } as MessageEvent));
      },
    };
    return w;
  };
}
/** A turn of the event loop, for a stand-in worker's answer to land between two frames. */
const turn = (): Promise<void> => new Promise((r) => setImmediate(r));
/** The longest the walk waits for the Lobule and the Sinusoid to be built and primed (ms of wall time). */
const PRIME_WAIT_MS = 120_000;
/** A load sample is taken once every this many frames of the walk. */
const LOAD_EVERY = 100;
/** The frames after an open that are held to the budget. */
const OPEN_FRAMES = 40;

export interface Walk {
  pending: number; made: number; after: number; over: string[]; worst: string[]; slowSteps: string[]; modelOver: string[]; glideOver: string[]; modelWorst: string;
  /** the budget ledger over every frame after the boot frames (clock/ledger.ts, node caps): every part over its cap, with its worst frame and what the walk was doing then */
  ledger: { counted: number; overOwn: number; rows: LedgerEntryT[] };
  /** the same for the frames in the Lobule and the Sinusoid, kept apart (their cell plate and vessel colours come from stand-in workers, standInWorkers; their other workers' work is still painted on the page in node) */
  microLedger: { counted: number; overOwn: number; rows: LedgerEntryT[] };
  /** frames walked, and the walk's wall time (ms) */
  frames: number; ms: number;
  /** a load sample every LOAD_EVERY frames: how crowded the machine was while it walked (tests/walk-load.ts) */
  load: import('./walk-load.ts').LoadRecord;
}
/** What the full walk does (frame-cost-walk): `ahead` with the background's work made first, `race` without; null is the first-open walk alone. */
export type Mode = 'ahead' | 'race' | null;

/**
 * Boots a phone-size scene, lets the background make what it makes ahead (`slowSteps`: each of its steps over `stepBudget` ms), then opens every device, procedure and the Circuit
 * (`over`: each open with a frame over `budget` ms).
 */
export async function walk(budget: number, stepBudget: number, mode: Mode = null, states: PresetStateT[] = []): Promise<Walk> {
  const wall0 = performance.now();
  // (a real patient, so every engine frame reaches the scene as it does in the app: the vessels' live widths, the disease, the presence)
  const stateOf = async (id: string): Promise<PresetStateT> => states.find((x) => x.id === id) ?? presetState(id);
  const [well, sick] = [await stateOf('healthy'), await stateOf('cirr-decomp')];
  if (mode) standInWorkers();
  const src = fixedSource({ ...well.frame, running: true } as never, well.params, { P: well.healthyP, Q: well.frame.Q as never });
  const s = new CelScene({ source: src });
  await s.organsBuilt;
  s.resize(440, 894); s.setPhone(true);
  let now = 0, frames = 0;
  const load = walkLoad();
  // (every frame after the boot frames goes to the ledger, as the clock hands ?perf's on the phone: the model's numbers as 'engine: vessel data', each of the figure's systems as
  //  'camera: scene <id>'; `doing` is what the walk was doing, the ledger's "asked by")
  const ledger = createLedger({ speedup: NODE_SPEEDUP, from: () => (counting ? 0 : undefined) });
  const microLedger = createLedger({ speedup: NODE_SPEEDUP, from: () => (counting ? 0 : undefined) });
  let counting = false, doing = 'boot', inMicro = false;
  const cost = new Map<string, number>(), phases = { engine: 0, tween: 0, camera: 0, render: 0, tags: 0 };
  const frame = (engineMs = 0): { ms: number; by: string } => {
    const was = { ...s.systemMs };
    if (frames % LOAD_EVERY === 0) load.sample();
    now += 16; s.update(now); frames++;
    let ms = 0, by = '', top = 0;
    cost.clear();
    for (const k in s.systemMs) {
      const d = s.systemMs[k]! - (was[k] ?? 0);
      ms += d; if (d > top) { top = d; by = k; }
      if (d > 0) cost.set(`camera: scene ${k}`, d);
    }
    if (engineMs > 0) cost.set('engine: vessel data', engineMs);
    phases.engine = engineMs; phases.camera = ms;
    (inMicro ? microLedger : ledger).frame(frames, now, ms + engineMs, phases, cost, [doing]);
    return { ms, by };
  };
  s.dataChanged();
  for (let i = 0; i < 120; i++) frame();   // (the boot frames, under the splash)
  counting = true;   // (the lift: from here every frame is held to the budget)
  // what the app does after its first picture: the routes from their worker (route-client.ts), then the quiet background's jobs (Stage.tsx)
  for (const k of ROUTE_KINDS) route3d(k);
  for (const [tag, run] of [...s.procs.prepareJobs(), ...s.probes.prepareJobs(), ...s.disease.prepareJobs()]) prepareAhead(tag, run);
  // (each step of the quiet background timed: a step is a task of its own between two frames, so one over the budget is a held page, iPhone ?perf at 6425ffe6: 395 ms)
  // (`race`: the background never ran, so every cache is still to make when it is first asked for)
  const slowSteps: string[] = [];
  for (;;) {
    if (mode === 'race') break;
    const t0 = performance.now(), more = prepareStep(), ms = performance.now() - t0;
    if (ms > stepBudget) slowSteps.push(`${prepareMod.preparedLast}: ${ms.toFixed(1)} ms`);
    if (!more) break;
  }
  const pending = preparePending();
  // ENGINE FRAMES with everything made ahead (iPhone ?perf at 6425ffe6, "engine: vessel data" 32 to 51 ms: every parked catheter laid its path again on each
  // frame's vein widths): each new frame of numbers (`dataChanged`, the clock's 'engine' listener) is held to the budget (`modelOver`); the widths move a little
  // every frame as the model's do, then the patient changes and changes back (a case, a slide). The scene's frame after each is measured too (`modelWorst`,
  // `glideOver`), not yet held: a patient's glide is still 15 to 23 ms in node in places (the vessels' shapes, the belly's water).
  const modelOver: string[] = [], glideOver: string[] = [];
  let modelWorst = { ms: 0, at: '' };
  const engineFrame = (at: string): void => {
    doing = at.replace(/, engine frame \d+$/, ', engine frames');
    let t0 = performance.now(); s.dataChanged(); const dc = performance.now() - t0;
    t0 = performance.now(); const f = frame(dc); const up = performance.now() - t0;
    for (const [what, ms] of [['numbers', dc], ['next frame', up]] as const) {
      const by = what === 'next frame' ? `, most in "${f.by}"` : '';
      if (ms > modelWorst.ms) modelWorst = { ms, at: `${at} ${what}${by}` };
      if (ms > budget) (what === 'numbers' ? modelOver : glideOver).push(`${at}: ${what} ${ms.toFixed(1)} ms${by}`);
    }
  };
  for (const [name, st] of [['healthy', well], ['cirr-decomp', sick], ['healthy again', well]] as const) {
    const D = Float64Array.from(st.frame.D);
    if (name !== 'healthy') { gc(); src.set({ ...st.frame, D, running: true, jump: true } as never, st.params); engineFrame(`the patient changed to ${name}`); }
    for (let i = 0; i < 24; i++) {
      const k = 1 + 0.004 * Math.sin(i), Dk = D.map((d) => d * k);
      src.set({ ...st.frame, D: Dk, running: true } as never, st.params);
      engineFrame(`${name}, engine frame ${i}`);
    }
    for (let i = 0; i < 120; i++) frame();
  }
  const catheters = (): number => (s.procs as unknown as { caths: Map<string, unknown> }).caths.size;
  const made = catheters();

  const P = useProbes.getState;
  const kinds = [PROCS, MEASURES, GRAFTS, ENDO, PLUGS].flatMap((t) => Object.keys(t as object));
  const opens: [string, () => void, () => void][] = [
    ...['PV_TRUNK', 'V_SPL', 'RHV_IVC'].map((edge): [string, () => void, () => void] =>
      [`Doppler on ${edge}`, () => P().setDoppler({ on: true, edge, seg: null }), () => P().setDoppler({ on: false })]),
    ...(['liver', 'spleen'] as const).map((organ): [string, () => void, () => void] => [`FibroScan on the ${organ}`, () => P().setFibro({ on: true, organ }), () => P().setFibro({ on: false })]),
    ['the endoscope', () => P().setEndoscope({ on: true, place: false }), () => P().setEndoscope({ on: false })],
    ...kinds.map((k): [string, () => void, () => void] => [`the ${k} procedure`, () => s.procs.play(k, now), () => s.procs.clear(0)]),
    ['the Circuit', () => s.setView('circuit', now), () => s.setView('body', now)],
  ];
  const over: string[] = [], worsts: string[] = [];
  for (const [name, on, off] of opens) {
    gc();
    // (a device of the step before may still be leaving, and its frames fall in this step: 22 Dec's slow "TIPS" frame was the endoscope's, so the tag says it)
    doing = `open ${name}${s.probes.active ? ', a device of the step before still leaving' : ''}`;
    on();
    let worst = { ms: 0, by: '', at: 0 };
    // (what an open makes it makes in its first frames: the Doppler places itself once the camera has landed, a procedure lays its catheter as it starts; a later slow frame is the machine's)
    for (let i = 0; i < OPEN_FRAMES; i++) { const f = frame(); if (f.ms > worst.ms) worst = { ...f, at: i }; }
    for (let i = OPEN_FRAMES; i < 200; i++) frame();
    worsts.push(`${worst.ms.toFixed(1)} ${name} @${worst.at} ${worst.by}`);
    if (worst.ms > budget) over.push(`${name}: ${worst.ms.toFixed(1)} ms at its frame ${worst.at}, most in "${worst.by}"`);
    doing = `close ${name}`;
    off();
    for (let i = 0; i < 90; i++) frame();
  }
  const after = catheters();
  if (mode) {
    // EVERYTHING ELSE A PERSON CHANGES, each frame to the ledger: every patient in every view (the four views; the Lobule and Sinusoid once their parts are built, as the app's dive waits
    // for them), then every lens. A patient change is a jump frame, a few engine frames with the widths moving, then its glide.
    // (the micro views' parts, as the background builds them, waiting out each worker's answer as the app's slot does)
    const prime0 = performance.now();
    while (!s.microPrimedNow && performance.now() - prime0 < PRIME_WAIT_MS) if (s.microStep() && !s.microPrimedNow) await new Promise((r) => setTimeout(r, 5));
    if (!s.microPrimedNow) throw new Error(`the Lobule and the Sinusoid were not primed in ${PRIME_WAIT_MS / 1000} s`);
    // (in the micro views every frame is followed by a turn, so a stand-in worker's answer lands between frames as a phone's does)
    const tick = async (engineMs = 0): Promise<void> => { frame(engineMs); if (inMicro) await turn(); };
    for (const view of ['body', 'circuit', 'lobule', 'sinusoid'] as const) {
      doing = `view ${view}`;
      inMicro = view === 'lobule' || view === 'sinusoid';
      s.setView(view, now);
      for (let i = 0; i < 90; i++) await tick();
      for (const st of states) {
        const D = Float64Array.from(st.frame.D);
        doing = `${view}: patient ${st.id}`;
        gc();
        src.set({ ...st.frame, D, running: true, jump: true } as never, st.params);
        let t0 = performance.now(); s.dataChanged(); await tick(performance.now() - t0);
        for (let i = 0; i < 6; i++) {
          const k = 1 + 0.004 * Math.sin(i);
          src.set({ ...st.frame, D: D.map((d) => d * k), running: true } as never, st.params);
          t0 = performance.now(); s.dataChanged(); await tick(performance.now() - t0);
        }
        for (let i = 0; i < 45; i++) await tick();
      }
    }
    s.setView('body', now);
    for (let i = 0; i < 90; i++) frame();
    inMicro = false;
    for (const lens of LENS_IDS) {
      doing = `lens ${lens}`;
      s.setLens(lens, now);
      for (let i = 0; i < 40; i++) frame();
    }
  }
  s.dispose();
  return {
    pending, made, after, over, worst: worsts, slowSteps, modelOver, glideOver, modelWorst: `${modelWorst.ms.toFixed(1)} ms, ${modelWorst.at}`,
    ledger: { counted: ledger.counted, overOwn: ledger.overOwn, rows: ledger.rows() },
    microLedger: { counted: microLedger.counted, overOwn: microLedger.overOwn, rows: microLedger.rows() }, frames, ms: performance.now() - wall0, load: load.record(),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mode = (process.argv[4] ?? null) as Mode, file = process.argv[5];
  const states = file ? (JSON.parse(readFileSync(file, 'utf8')) as PresetStateT[]) : [];
  console.log(JSON.stringify(await walk(Number(process.argv[2]), Number(process.argv[3]), mode, states)));
  if (mode) process.exit(0);
}
