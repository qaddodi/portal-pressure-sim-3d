// The walk of tests/first-open-spikes.test.ts, run in a process of its own so each measurement is a cold one (a first open can be timed once a process:
// what it makes stays made). Run alone it prints its result as JSON: node tests/first-open-walk.ts <frame budget ms> <background step budget ms>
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
const { PROCS, MEASURES, GRAFTS, ENDO, PLUGS } = await import('../src/scene/procedures/copied/proc-anim.js');

// (a garbage collection inside a frame is the machine's, not the figure's: one is run before each open, so the walk times the figure's own work)
setFlagsFromString('--expose-gc');
const gc = runInNewContext('gc') as () => void;
/** The frames after an open that are held to the budget. */
const OPEN_FRAMES = 40;

export interface Walk { pending: number; made: number; after: number; over: string[]; worst: string[]; slowSteps: string[] }

/**
 * Boots a phone-size scene, lets the background make what it makes ahead (`slowSteps`: each of its steps over `stepBudget` ms), then opens every device, procedure and the Circuit
 * (`over`: each open with a frame over `budget` ms).
 */
export async function walk(budget: number, stepBudget: number): Promise<Walk> {
  const s = new CelScene();
  await s.organsBuilt;
  s.resize(440, 894); s.setPhone(true);
  let now = 0;
  const frame = (): { ms: number; by: string } => {
    const was = { ...s.systemMs };
    now += 16; s.update(now);
    let ms = 0, by = '', top = 0;
    for (const k in s.systemMs) { const d = s.systemMs[k]! - (was[k] ?? 0); ms += d; if (d > top) { top = d; by = k; } }
    return { ms, by };
  };
  for (let i = 0; i < 120; i++) frame();   // (the boot frames, under the splash)
  // what the app does after its first picture: the routes from their worker (route-client.ts), then the quiet background's jobs (Stage.tsx)
  for (const k of ROUTE_KINDS) route3d(k);
  for (const [tag, run] of [...s.procs.prepareJobs(), ...s.probes.prepareJobs()]) prepareAhead(tag, run);
  // (each step of the quiet background timed: a step is a task of its own between two frames, so one over the budget is a held page, iPhone ?perf at 6425ffe6: 395 ms)
  const slowSteps: string[] = [];
  for (;;) {
    const t0 = performance.now(), more = prepareStep(), ms = performance.now() - t0;
    if (ms > stepBudget) slowSteps.push(`${prepareMod.preparedLast}: ${ms.toFixed(1)} ms`);
    if (!more) break;
  }
  const pending = preparePending();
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
    on();
    let worst = { ms: 0, by: '', at: 0 };
    // (what an open makes it makes in its first frames: the Doppler places itself once the camera has landed, a procedure lays its catheter as it starts; a later slow frame is the machine's)
    for (let i = 0; i < OPEN_FRAMES; i++) { const f = frame(); if (f.ms > worst.ms) worst = { ...f, at: i }; }
    for (let i = OPEN_FRAMES; i < 200; i++) frame();
    worsts.push(`${worst.ms.toFixed(1)} ${name} @${worst.at} ${worst.by}`);
    if (worst.ms > budget) over.push(`${name}: ${worst.ms.toFixed(1)} ms at its frame ${worst.at}, most in "${worst.by}"`);
    off();
    for (let i = 0; i < 90; i++) frame();
  }
  const after = catheters();
  s.dispose();
  return { pending, made, after, over, worst: worsts, slowSteps };
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(JSON.stringify(await walk(Number(process.argv[2]), Number(process.argv[3]))));
