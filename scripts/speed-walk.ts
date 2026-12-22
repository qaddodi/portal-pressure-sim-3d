// The speed guard's walk (scripts/speed-guard.mjs): `node scripts/speed-walk.ts <tree> <other>` loads a sick patient and a phone-size figure from each and prints what loading and each view cost.
// Counts (draws, triangles, passes, uploads) come from a stand-in renderer and repeat exactly; milliseconds are CPU time, so only the two trees of one run are comparable.
import { readFileSync } from 'node:fs';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VIEWS = ['body', 'circuit', 'lobule', 'sinusoid'];
const W = 440, H = 894, DPR = 2, SETTLE_FRAMES = 250, BATCHES = 12, BATCH = 25;

type Side = Awaited<ReturnType<typeof open>>;
let current = { now: 0 };

/** One tree's model and figure, loaded into this process: its modules are its own, so two trees run side by side. */
async function open(tree: string) {
  const root = pathToFileURL(`${resolve(tree)}/`);
  const load = (p: string): Promise<any> => import(new URL(p, root).href);
  const bytes = (p: string, zipped = false): ArrayBuffer => {
    const b = readFileSync(new URL(p, root)), u = zipped ? gunzipSync(b) : b;
    return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;
  };
  const me = { now: 0 };
  current = me;
  const meshes = await load('src/scene/organs/meshes.ts');
  meshes.setOrganData(bytes('public/anatomy/organs.bin'));
  (await load('src/scene/organs/organ-art.ts')).setArtData(JSON.parse(readFileSync(new URL('public/anatomy/organ-art.json', root), 'utf8')));
  meshes.setBakedOrgans((await load('src/scene/organs/baked.ts')).decodeOrgans(bytes('public/anatomy/organs-baked.bin', true)));
  const { CelScene } = await load('src/scene/scene.ts');
  const { fixedSource } = await load('src/scene/model-source.ts');
  const { createCore } = await load('src/engine/hales/host/worker-core.js');
  const three = await load('node_modules/three/build/three.module.js');
  const sent: any[] = [];
  let s: any, src: any, frame: any, params: any, D: Float64Array, n = 0;

  // ---- the stand-in renderer: what each pass asks the graphics chip to draw, and what it sends again
  const calls = { passes: 0, draws: 0, tris: 0, upload: 0 };
  const versions = new WeakMap<object, number>(), frustum = new three.Frustum(), pm = new three.Matrix4();
  const draw = (scene: any, cam: any): void => {
    calls.passes++;
    scene.updateMatrixWorld?.();
    if (!cam.parent) cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const visit = (m: any): void => {
      if (m.visible === false) return;
      const pos = (m.isMesh || m.isLine || m.isPoints) && m.layers.test(cam.layers) ? m.geometry?.getAttribute('position') : null;
      if (pos && m.material?.visible !== false && (!m.frustumCulled || m.isInstancedMesh || frustum.intersectsObject(m))) {
        const g = m.geometry, total = g.index ? g.index.count : pos.count;
        const tris = Math.floor(Math.max(0, Math.min(total - g.drawRange.start, g.drawRange.count)) / 3);
        const copies = m.isInstancedMesh ? m.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, 1e7) : 1;
        if (tris > 0 && copies > 0) { calls.draws++; calls.tris += tris * copies; }
        for (const a of [...Object.values(g.attributes), g.index] as any[]) {
          if (!a) continue;
          const buf = a.isInterleavedBufferAttribute ? a.data : a, had = versions.get(buf);
          if (had === buf.version) continue;
          versions.set(buf, buf.version);
          if (had === undefined) continue;
          const ranges: { count: number }[] = buf.updateRanges ?? [];
          calls.upload += ranges.length ? ranges.reduce((x, r) => x + r.count, 0) * buf.array.BYTES_PER_ELEMENT : buf.array.byteLength;
        }
      }
      for (const c of m.children) visit(c);
    };
    visit(scene);
  };
  let target: unknown = null;
  const known: Record<string, unknown> = {
    autoClear: true, render: draw, info: { render: {}, memory: {}, programs: [] },
    capabilities: { isWebGL2: true, maxSamples: 4, maxTextureSize: 4096, maxTextures: 16, getMaxAnisotropy: () => 4, precision: 'highp', vertexTextures: true },
    getPixelRatio: () => DPR, getDrawingBufferSize: (v: any) => v.set(W * DPR, H * DPR), getSize: (v: any) => v.set(W, H),
    getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; }, getClearColor: (v: any) => v.set(0), getClearAlpha: () => 1,
    getContext: () => new Proxy({}, { get: (_t, k) => (k === 'getExtension' ? () => null : typeof k === 'string' && k === k.toUpperCase() ? 1 : () => 0) }),
    properties: { get: () => ({}), has: () => false }, extensions: { has: () => true, get: () => null },
  };
  const gl = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : () => undefined), set: (t, k, v) => { t[k as string] = v; return true; } });

  /** One frame as the page makes it, with a new set of numbers from the model every sixth. */
  const step = (): void => {
    current = me;
    if (n++ % 6 === 0) { const k = 1 + 0.004 * Math.sin(n / 6); src.set({ ...frame, D: D.map((d: number) => d * k), running: true }, params); s.dataChanged(); }
    s.update(me.now += 16); s.render(gl);
  };
  return {
    step, calls, sent,
    /** The model brings a sick patient to rest: what picking one costs. An unchanged model is run once and both figures read its answer. */
    async patient(ran?: unknown[]): Promise<void> {
      current = me;
      if (ran) sent.push(...ran);
      else {
        const core = createCore((m: unknown) => sent.push(m));
        await core.handle({ type: 'init' });
        await core.handle({ type: 'run', running: false });
        await core.handle({ type: 'preset', id: 'cirr-decomp', reqId: 1 });
        await core.handle({ type: 'healthyProfile', reqId: 2 });
        core.dispose();
      }
      frame = sent.filter((m) => m.type === 'frame').at(-1); params = sent.find((m) => m.type === 'presetLoaded').params;
      D = Float64Array.from(frame.D);
      src = fixedSource({ ...frame, running: true }, params, { P: sent.find((m) => m.type === 'healthy').P, Q: frame.Q });
    },
    /** The figure from nothing to its first frames. */
    async build(): Promise<void> {
      current = me;
      s?.dispose();
      s = new CelScene({ source: src });
      await s.organsBuilt;
      current = me;
      s.resize(W, H); s.setPhone(true); s.setRoom({ x: 0, y: 0, w: W, h: H }, me.now);
      s.dataChanged();
      for (let i = 0; i < 5; i++) s.update(me.now += 16);
    },
    /** The Lobule and Sinusoid's parts, built as the app's dive waits for them. */
    async prime(): Promise<void> {
      current = me;
      for (let i = 0; i < 120; i++) s.update(me.now += 16);
      for (let i = 0; i < 40000 && !s.microPrimedNow; i++) if (s.microStep() && !s.microPrimedNow) await turn(5);
    },
    async show(view: string): Promise<void> {
      current = me; s.setView(view, me.now);
      for (let i = 0; i < SETTLE_FRAMES; i++) { step(); await turn(); }
    },
  };
}

const turn = (ms = 0): Promise<void> => new Promise((r) => (ms ? setTimeout(r, ms) : setImmediate(r)));
const middle = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** Both trees walked in one process, turn about, so a busy machine slows both alike. `a` is loaded first; `model` is 'same' when the two trees' engines are. */
export async function walk(a: string, b: string, model = 'own'): Promise<Record<string, unknown>[]> {
  // the page's clock is the walk's own (one a tree), so every glide and dive lands after the same number of frames on any machine
  performance.now = () => current.now;
  setFlagsFromString('--expose-gc');
  const gc = runInNewContext('gc') as () => void;
  const cpu = (): number => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
  const timed = async (run: () => Promise<unknown> | unknown): Promise<number> => { gc(); const t = cpu(); await run(); return cpu() - t; };

  const sides: Side[] = [await open(a), await open(b)];
  const out = [{ patientMs: 0, sceneMs: Infinity, views: {} as Record<string, unknown> }, { patientMs: 0, sceneMs: Infinity, views: {} as Record<string, unknown> }];
  for (const i of [0, 1]) out[i]!.patientMs = i && model === 'same' ? out[0]!.patientMs : await timed(() => sides[i]!.patient());
  if (model === 'same') await sides[1]!.patient(sides[0]!.sent);
  // (there, back and there, so neither tree keeps the warmest place; each one's fastest build is compared)
  for (const i of [0, 1, 1, 0, 0, 1]) out[i]!.sceneMs = Math.min(out[i]!.sceneMs, await timed(() => sides[i]!.build()));
  for (const side of sides) await side.prime();
  for (const view of VIEWS) {
    for (const side of sides) { await side.show(view); Object.assign(side.calls, { passes: 0, draws: 0, tris: 0, upload: 0 }); }
    const first: number[] = [], ratio: number[] = [];
    gc();
    for (let k = 0; k < BATCHES; k++) {
      const ms = [0, 0];
      for (const i of k % 2 ? [1, 0] : [0, 1]) { const t = cpu(); for (let f = 0; f < BATCH; f++) sides[i]!.step(); ms[i] = (cpu() - t) / BATCH; }
      first.push(ms[0]!); ratio.push(ms[1]! / ms[0]!);
    }
    const base = middle(first), times = [base, base * middle(ratio)];
    for (const i of [0, 1]) {
      const c = sides[i]!.calls, per = (x: number): number => Math.round((x / (BATCHES * BATCH)) * 100) / 100;
      out[i]!.views[view] = { passes: per(c.passes), draws: per(c.draws), tris: Math.round(per(c.tris)), uploadKb: per(c.upload / 1024), ms: times[i] };
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  console.log(`SPEED ${JSON.stringify(await walk(process.argv[2] ?? '.', process.argv[3] ?? '.', process.argv[4]))}`);
  process.exit(0);
}
