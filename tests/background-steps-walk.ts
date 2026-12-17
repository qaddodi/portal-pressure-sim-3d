// The walk of tests/background-step-cap.test.ts, in a process of its own (a cache made once stays made, so every run is a cold one). It boots a phone-size scene on a scarred patient,
// starts every background job that node can run the way the app starts it (Stage.tsx after the first picture, the views that make their own), and lets the page's one background slot
// (clock/idle.ts) run them all to their end, each step timed. Prints the slot's stats as JSON: node tests/background-steps-walk.ts
import { readFileSync } from 'node:fs';
import { setSlotStepCap, slotPending, slotStats, whenQuiet } from '../src/clock/idle.ts';
import { nodeMs, STEP_CAP_MS } from '../src/clock/budget.ts';

// (the cap the slot counts against: node's half of the phone's, set before any job is made)
setSlotStepCap(nodeMs(STEP_CAP_MS));

const { setOrganData, organsReady } = await import('../src/scene/organs/meshes.ts');
const { setArtData } = await import('../src/scene/organs/organ-art.ts');
{
  const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));
}
const { CelScene } = await import('../src/scene/scene.ts');
const { fixedSource } = await import('../src/scene/model-source.ts');
const { bodyTargets } = await import('../src/scene/disease/targets.ts');
const { presetState } = await import('./b4-presets.ts');
const { route3d } = await import('../src/scene/procedures/route3d.ts');
const { ROUTE_KINDS } = await import('../src/scene/procedures/route.ts');
const { prepareAhead, prepareStep } = await import('../src/scene/prepare.ts');
const prepareMod = await import('../src/scene/prepare.ts');
const { solverWarmer } = await import('../src/scene/labels/solver-warm.ts');
const { startCalibration } = await import('../src/clock/calibrate.ts');
const { walkLoad } = await import('./walk-load.ts');
const { bindSplit, splitWant } = await import('../src/scene/twin/split.ts');

/** stats: the slot's, per job; load: a sample every 25 turns, how crowded the machine was (tests/walk-load.ts) */
export interface StepsWalk { stats: ReturnType<typeof slotStats>; pending: number; ms: number; load: import('./walk-load.ts').LoadRecord }

export async function walkSteps(): Promise<StepsWalk> {
  const p = await presetState('cirr-decomp');
  const s = new CelScene({ source: fixedSource({ ...p.frame, running: false } as never, p.params, { P: p.healthyP, Q: p.frame.Q as never }) });
  await s.organsBuilt; await organsReady;
  s.resize(440, 894); s.setPhone(true);
  s.disease.organs.setBody(bodyTargets(p.frame, p.params, p.healthyP), true);
  s.dataChanged();
  let now = 1000;
  const frame = (): void => { now += 16; s.update(now); };
  for (let i = 0; i < 120; i++) frame();   // (the boot frames, under the splash)
  // what the app starts after its first picture (Stage.tsx), the jobs node can run: the lazy caches, the Circuit's skins, the micro views; then the label solver's warm-up (LabelLayer.tsx)
  for (const k of ROUTE_KINDS) route3d(k);
  for (const [tag, run] of [...s.procs.prepareJobs(), ...s.probes.prepareJobs(), ...s.disease.prepareJobs()]) prepareAhead(tag, run);
  whenQuiet(() => !prepareStep(), { tag: 'prepare', budgetMs: 0, label: () => prepareMod.preparedLast });
  s.startCircuitSkins();
  s.buildMicroIdle();
  whenQuiet(solverWarmer(), { tag: 'solver-warm', budgetMs: 3 });
  startCalibration(() => performance.now());
  // (the split orbit's second figure, as a slide that compares two patients asks for it: the twin is a whole scene made a step at a time)
  const healthy = await presetState('healthy');
  bindSplit({ scene: s, stage: () => ({ w: 440, h: 894 }), look: () => s.currentLook, phone: () => true });
  splitWant({ left: 'Healthy', right: 'Decompensated', then: { key: 'walk', frame: healthy.frame as never, params: healthy.params } });
  const t0 = performance.now(), load = walkLoad();
  let turn = 0;
  // (the slot runs its jobs in tasks of their own between the page's frames: a frame, then a turn of the event loop, until every job is done)
  while (slotPending() > 0 && performance.now() - t0 < 240_000) {
    frame();
    if (++turn % 25 === 0) load.sample();
    await new Promise((r) => setTimeout(r, 2));
  }
  const out = { stats: slotStats(), pending: slotPending(), ms: performance.now() - t0, load: load.record() };
  bindSplit(null);
  s.dispose();
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) { console.log(JSON.stringify(await walkSteps())); process.exit(0); }
