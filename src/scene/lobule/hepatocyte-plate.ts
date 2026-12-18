// The cell plate on the page (the GPU part of hepatocytes.ts, kept apart so the cell worker's graph carries no three).
import { CustomBlending, DataTexture, DoubleSide, LinearFilter, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, RGBAFormat, ShaderMaterial, UnsignedByteType, Vector2, Vector3 } from 'three';
import type { Texture } from 'three';
import { fanPlate, lobClipUniforms } from './plate-gl.ts';
import { MICRO_DPR } from '../micro3d/cel3d.ts';
import { hexAbout, type LobuleNet } from './geometry.ts';
import { PLATE_BOX, PLATE_PX, PLATE_S } from './plate.ts';
import { lookColours } from './lz-colours.ts';
import type { LookId } from '../../looks/looks.ts';
import type { StainKind } from './trichrome.ts';
import { CELLS_FS, CELLS_VS, ID_N, MORPH_FRAMES, PX, RPX, SD_N, SEED_ROWS, SEED_W, cellColours, cellDataSteps, clamp, type SecondLayout } from './hepatocytes.ts';
import { clock } from '../../clock/frame.ts';
import { CellClient, discCentre, lazyMorph, seedTable, stepsFor, toPx, writeMorph, type CellData, type MorphData } from './hepatocytes.ts';
import { mixByStain, triPalette, type StainWeights } from './trichrome.ts';

/** How fast the morph may move while the second layout is swapped (a share of its range a millisecond: all of it in 0.6 s). */
const MORPH_PER_MS = 1 / 600;
/** The cells' textures (the distance, the ids, the seeds): texture-budget.ts counts them. */
const CELL_TEXTURES = ['uSd', 'uIds', 'uSeeds'] as const;
const dataTex = (data: Uint8Array, w: number, h: number, linear: boolean): DataTexture => {
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType);
  t.minFilter = linear ? LinearFilter : NearestFilter; t.magFilter = linear ? LinearFilter : NearestFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true;
  return t;
};

/** The second layout being built aside while the state asks for the other kind. */
interface Swap { kind: SecondLayout; data: CellData | null; box: { data?: CellData; lazy?: Generator<void> }; gen: Generator<void> | null; client: CellClient | null }

/** The cell plate: one plane the size of the marks plate, under it, drawing CELLS_FS from the data above. */
export class CellPlate {
  readonly mesh: Mesh;
  readonly mat: ShaderMaterial;
  private gen: Generator<void> | null;
  private readonly box: { data?: CellData; lazy?: Generator<void> } = {};
  private look = '';
  ready = false;
  /** The worker that builds the data off the page (CellClient), or null: the page builds it in steps. */
  private readonly client: CellClient | null;
  private readonly net: LobuleNet;
  private asked = false;
  /** Called once the worker's data is in (the Lobule asks for a frame, and the priming that stood down for it goes on). */
  onLanded: (() => void) | null = null;
  /** Called when the worker's morph is in (the Lobule asks for a frame to lay its maps). */
  onMorphIn: (() => void) | null = null;
  /** The data is in without its morph and the worker is still making it: the plate stands down on it, nothing built on the page. */
  private morphWait = false;
  constructor(net: LobuleNet, side: number, fade: { value: number }, z: number, client: CellClient | null = null) {
    const blank = dataTex(new Uint8Array(4), 1, 1, false);
    this.mat = new ShaderMaterial({ name: 'lobule cells',
      vertexShader: CELLS_VS, fragmentShader: CELLS_FS,
      uniforms: { uSd: { value: blank }, uIds: { value: blank }, uSeeds: { value: blank }, uMixL: { value: 0 }, uFrameA: { value: 1 }, uFrameB: { value: 2 }, uCu: { value: 0 },
        uSwell: { value: new Vector2() }, uCv: { value: new Vector3() }, uOpacity: { value: 0 }, uDark: { value: 1 },
        uZ3: { value: new Vector3() }, uZ1: { value: new Vector3() },
        uNucFill: { value: new Vector3() }, uNucRim: { value: new Vector3() }, uNucleolus: { value: new Vector3() }, uLipo: { value: new Vector3() }, fade,
        uDisse: { value: new Vector3() }, uZ3T: { value: new Vector3() }, uZ1T: { value: new Vector3() }, uNucFillT: { value: new Vector3() }, uTriK: { value: 0 },
          uInkDL: { value: -0.22 }, uMemT: { value: 1 }, uDpr: MICRO_DPR,
          // (the Voronoi lobule's warp, the regular hexagon until the Lobule hands it the view's: geometry.ts lobWarp)
          uWarp: { value: hexAbout([0, 0]).map(([x, y]) => new Vector2(x, y)) }, ...lobClipUniforms() },
      transparent: true, depthWrite: false, depthTest: true, side: DoubleSide,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
    });
    this.mesh = new Mesh(fanPlate(side), this.mat);
    this.mesh.position.z = z; this.mesh.name = 'lobule3d/hepatocytes-v1'; this.mesh.frustumCulled = false;
    this.net = net; this.client = client?.available ? client : null;
    this.gen = this.client ? null : cellDataSteps(net, this.box, false);
    const cv = net.courses.find((c) => c.kind === 'cv');
    this.cvAt = cv ? toPx(discCentre(cv)[0], discCentre(cv)[1]) : [PX / 2, PX / 2];
  }
  private readonly cvAt: [number, number];
  /** The central vein's live wall radius (lobule radii, view.ts cvRadiusNow). */
  setCv(r: number): void { (this.mat.uniforms.uCv!.value as Vector3).set(this.cvAt[0], this.cvAt[1], r * RPX); }
  /** The longest step of the build seen so far (stepsFor), and which of the finishing steps is next. */
  private readonly seen = { longest: 0 };
  private finishAt = 0;
  /** Asks the worker for the data (once; nothing without a worker). */
  start(): void {
    if (this.asked || !this.client) return;
    this.asked = true;
    const kind = this.kind;
    this.client.ask((d) => {
      // (no data: the page builds it in steps after all, as with no worker)
      if (d) { this.box.data = d; this.morphWait = !d.morph; } else this.gen = cellDataSteps(this.net, this.box, false, kind);
      this.onLanded?.();
    }, (m) => this.morphLanded(m), kind);
  }
  /** The worker's morph, or null when it failed (the page then builds it in steps, as with no worker). Not wanted once the page has begun its own. */
  private morphLanded(m: MorphData | null): void {
    const d = this.box.data;
    if (!this.morphWait || !d) return;
    this.morphWait = false;
    if (m) d.morph = m; else this.box.lazy = lazyMorph(d);
    this.onMorphIn?.();
  }
  /** Whether the data is being built in the worker: nothing for the page to do meanwhile, and nothing on screen moves for it. */
  get waiting(): boolean { return !this.ready && !this.box.data && !this.gen; }
  /** A few ms of the data's build (or of laying the worker's in); true once it stands (the textures are sent then). */
  step(budgetMs: number, now: () => number): boolean {
    if (this.ready) return true;
    if (this.waiting) { this.start(); return false; }
    if (this.gen) { this.touched = true; if (stepsFor(this.gen, budgetMs, now, this.seen)) this.gen = null; return false; }
    // (then the textures and the seed table, a step each: together they were one 14 ms step in node, the 12 MB map grid's clearing most of it)
    const d = this.box.data!, u = this.mat.uniforms;
    if (this.finishAt === 0) {
      u.uSd!.value = dataTex(d.sd, SD_N, SD_N, true);
      // (twelve map slots in a 3 x 4 grid: 0 healthy, 1 to 7 the morph's keyframes, 8 cirrhotic, 9 the morph's keyframe 0; the morph's maps come lazily, stepMorph)
      this.idGrid = new Uint8Array(ID_N * 3 * ID_N * 4 * 4);
      this.finishAt = 1; return false;
    }
    if (this.finishAt === 1) { this.putMap(0, d.healthy.ids); this.putMap(8, d.cirrhosis.ids); this.finishAt = 2; return false; }
    // (the worker's data comes with the morph's maps: laid in the grid now, a step of their own, so the grid goes to the GPU once with them all)
    // (a map a step: the morph's keyframes together were one 4 to 5 ms step in node, 11 Dec)
    if (this.finishAt === 2 && d.morph?.done) { if (this.framesPut < d.morph.frames.length) { this.stepMorphMaps(1); return false; } this.finishAt = 3; }
    u.uIds!.value = dataTex(this.idGrid!, ID_N * 3, ID_N * 4, false);
    this.seedBytes = seedTable(d);
    this.laidT = -1;
    u.uSeeds!.value = dataTex(this.seedBytes, SEED_W, SEED_ROWS, false);
    this.ready = true;
    return true;
  }
  private lookTo: ReturnType<typeof cellColours> | null = null;
  /** The look's colours, applied AT ONCE: the page and the figure cross-fade on the one look token (looks/glide.ts GLIDE_MS), so the cells keep no clock of their own.
   *  The Trichrome stain is not a look: it eases on the lens's one value (`setStain`), the same for every part. */
  setLook(look: LookId): boolean {
    if (look !== this.look) { this.lookTo = cellColours(look); this.look = look; this.setStainPalette(); }
    this.look = look;
    const c = this.lookTo;
    if (!c) return false;
    const u = this.mat.uniforms;
    const to = (key: string, x: number[]): void => { (u[key]!.value as Vector3).set(x[0]!, x[1]!, x[2]!); };
    const goal = c.dark ? 1 : 0;   // (the page's look token eases the cross-fade; this is its end state)
    u.uDark!.value = goal;
    to('uZ3', c.z3); to('uZ1', c.z1); to('uNucFill', c.nucFill); to('uNucRim', c.nucRim); to('uNucleolus', c.nucleolus); to('uLipo', c.lipo);
    this.lookTo = null;
    return false;
  }
  /** The stain's palette for the look and the stain shown (laid at once: it shows only as much as `setStain` lets it, and the kind changes only at 0, stain.ts). */
  /** Each stain's share of the stain the cells wear (stainWeights: one stain 1, or a straight switch crossing, lobule3d.ts stepStain). */
  private stainW: StainWeights = { hne: 0, trichrome: 1, reticulin: 0 };
  private setStainPalette(): void {
    if (!this.look) return;
    const look = this.look as LookId, w = this.stainW, u = this.mat.uniforms;
    const C = { hne: cellColours(look, 'hne'), trichrome: cellColours(look, 'trichrome'), reticulin: cellColours(look, 'reticulin') };
    const by = (k: 'z3' | 'z1' | 'nucFill' | 'disse') => mixByStain(w, { hne: C.hne[k], trichrome: C.trichrome[k], reticulin: C.reticulin[k] });
    // (silver outlines the plate on its sinusoid faces, never cell from cell: the cells' own outline goes with the Reticulin's share)
    u.uMemT!.value = 1 - w.reticulin;
    (u.uZ3T!.value as Vector3).set(...by('z3')); (u.uZ1T!.value as Vector3).set(...by('z1')); (u.uNucFillT!.value as Vector3).set(...by('nucFill'));
    (u.uDisse!.value as Vector3).set(...by('disse'));
    (u.uInkDL as { value: number }).value = triPalette(C.trichrome.dark).inkDL;
  }
  /** How much stain the cells wear, 0 to 1: the ONE eased value (lobule3d.ts stepStain), the same every part of the scene reads; `w` each stain's share of it (or one kind). */
  setStain(k: number, w: StainWeights | StainKind | null = 'trichrome'): void {
    const ws: StainWeights = typeof w === 'object' && w ? w : { hne: 0, trichrome: 0, reticulin: 0, ...(w ? { [w]: 1 } : { trichrome: 1 }) };
    if (ws.hne !== this.stainW.hne || ws.trichrome !== this.stainW.trichrome || ws.reticulin !== this.stainW.reticulin) { this.stainW = ws; this.setStainPalette(); }
    this.mat.uniforms.uTriK!.value = k;
  }
  /** Which second layout the data holds (docs/approved/nrh-field.md). A kind the data lacks is built aside (`swap`) and laid in at the healthy layout, where the two are one picture:
   *  the morph eases back to healthy (at most MORPH_LIMIT of its range a second), the kind changes, and it eases out again. */
  private kind: SecondLayout = 'cirrhosis';
  private touched = false;
  private swap: Swap | null = null;
  private mShown = 0;
  private mAt = -1;
  private limited = false;
  get secondKind(): SecondLayout { return this.kind; }
  /** Before the data is asked for: the kind it is built as. After: nothing (the state machine in setState answers the state). */
  setKind(k: SecondLayout): void {
    if (this.asked || this.touched || this.box.data || k === this.kind) return;
    this.kind = k;
    if (!this.client && this.gen) this.gen = cellDataSteps(this.net, this.box, false, k);
  }
  private askSwap(k: SecondLayout): void {
    if (this.swap?.kind === k) return;
    this.swap?.client?.dispose();
    const sw: Swap = { kind: k, data: null, box: {}, gen: null, client: null };
    this.swap = sw;
    const client = new CellClient();
    if (!client.available) { sw.gen = cellDataSteps(this.net, sw.box, true, k); return; }
    sw.client = client;
    client.ask((d) => {
      if (this.swap !== sw) return;
      if (!d) { sw.gen = cellDataSteps(this.net, sw.box, true, k); return; }
      sw.data = d; if (d.morph) this.onMorphIn?.();
    }, (m) => {
      if (this.swap !== sw || !sw.data) return;
      if (m) sw.data.morph = m; else sw.box.lazy = lazyMorph(sw.data);
      this.onMorphIn?.();
    }, k);
  }
  /** The swapped-in layout and its morph, laid in the map grid and the seed table in place (the textures are the GPU's already: they are re-sent once). */
  private install(nd: CellData): void {
    const d = this.box.data!, u = this.mat.uniforms;
    d.cirrhosis = nd.cirrhosis; d.morph = nd.morph; d.kind = nd.kind;
    this.putMap(8, d.cirrhosis.ids);
    this.framesPut = 0; this.stepMorphMaps();
    (u.uIds!.value as DataTexture).needsUpdate = true;
    this.seedBytes!.set(seedTable(d)); this.laidT = -1; (u.uSeeds!.value as DataTexture).needsUpdate = true;
    this.kind = nd.kind ?? 'cirrhosis'; this.swap = null; this.morphWait = false; this.box.lazy = undefined;
  }
  /** The state now: congestion, the septa's maturity (cirrhotic layout from septU 0.55 to 0.85), the sinusoids' widening, and NRH's nodules (`nrhU`). */
  setState(congU: number, septU: number, swell: { whole: number; share: number }, nrhU = 0, nowMs = clock.nowReal()): void {
    const u = this.mat.uniforms, t = clamp((septU - 0.55) / 0.3), mC = t * t * (3 - 2 * t), tn = clamp(nrhU), mN = tn * tn * (3 - 2 * tn);
    // (cirrhosis wins where both are asked; with neither, the layout stays as it is)
    const want: SecondLayout = mC > 0.0005 ? 'cirrhosis' : mN > 0.0005 ? 'nrh' : this.kind;
    if (want !== this.kind && this.ready) { this.limited = true; this.askSwap(want); } else if (this.swap) { this.swap.client?.dispose(); this.swap = null; }
    if (!this.ready) this.setKind(want);
    const sw = this.swap;
    if (want !== this.kind && this.mShown <= 0.0005 && sw?.kind === want && sw.data?.morph?.done && !sw.box.lazy) this.install(sw.data);
    const goal = want !== this.kind ? 0 : want === 'nrh' ? mN : mC;
    // (real time, not page time: a frozen or scaled clock (the snapshot tool, the audit's speed) must not stop or race the swap)
    const dt = this.mAt < 0 ? 0 : Math.min(clock.hitchCap(100), nowMs - this.mAt);
    this.mAt = nowMs;
    if (this.limited) {
      const k = dt * MORPH_PER_MS;
      this.mShown += Math.abs(goal - this.mShown) <= k ? goal - this.mShown : Math.sign(goal - this.mShown) * k;
      if (this.mShown === goal && want === this.kind) this.limited = false;
    } else this.mShown = goal;
    const m = this.mShown;
    u.uCu!.value = congU; u.uMixL!.value = m; (u.uSwell!.value as Vector2).set(swell.whole, swell.share);
    const q = Math.min(MORPH_FRAMES - 1e-6, m * MORPH_FRAMES), fa = Math.floor(q);
    u.uFrameA!.value = fa === 0 ? 9 : fa; u.uFrameB!.value = fa + 1;
    this.goal = m;
    // (a state between the two before the morph is built: build the rest now, once; with the worker's morph still on its way, here, and its answer let go)
    if (m > 0.0005 && m < 0.9995 && this.ready && this.morphWait) { this.morphWait = false; this.box.lazy = lazyMorph(this.box.data!); }
    // (and the worker's morph that is in but not yet laid in the map grid: the frames only lay it while the Lobule is seen)
    const unlaid = this.ready && !!this.box.data?.morph && this.framesPut < this.box.data.morph.frames.length;
    if (m > 0.0005 && m < 0.9995 && (this.box.lazy || unlaid)) this.finishMorph();
    this.layMorph(m);
  }
  private idGrid: Uint8Array | null = null;
  private goal = 0;
  private framesPut = 0;
  /** One 512 px map into slot k of the grid. */
  private putMap(k: number, m: Uint8Array): void {
    const W = ID_N * 3, g = this.idGrid!;
    for (let y = 0; y < ID_N; y++) g.set(m.subarray(y * ID_N * 4, (y + 1) * ID_N * 4), (((Math.floor(k / 3) * ID_N + y) * W) + (k % 3) * ID_N) * 4);
  }
  /** The morph's maps, a few ms of a frame each, after the layouts stand (the page's first seconds stay free of it). True once all are laid. */
  stepMorph(budgetMs: number, now: () => number): boolean {
    if (!this.ready) return false;
    const sw = this.swap;
    if (sw?.gen) { if (stepsFor(sw.gen, budgetMs, now, this.seen)) { sw.gen = null; sw.data = sw.box.data ?? null; } return false; }
    if (sw?.box.lazy) { if (stepsFor(sw.box.lazy, budgetMs, now, this.seen)) sw.box.lazy = undefined; return false; }
    if (this.limited) return false;
    // (the worker's morph is on its way: nothing for the page to do, and `onMorphIn` asks the frame it lands in)
    if (this.morphWait) return true;
    const lazy = this.box.lazy, d = this.box.data!;
    if (lazy) {
      if (stepsFor(lazy, budgetMs, now, this.seen)) this.box.lazy = undefined;
    }
    if (this.stepMorphMaps()) (this.mat.uniforms.uIds!.value as DataTexture).needsUpdate = true;
    return !this.box.lazy && this.framesPut >= MORPH_FRAMES + 1;
  }
  /** Lays the morph's keyframes built so far in the map grid, `most` of them at most; true when any was laid. */
  private stepMorphMaps(most = Infinity): boolean {
    const fr = this.box.data?.morph?.frames ?? [];
    let put = false, n = 0;
    while (this.framesPut < fr.length && n++ < most) { const k = this.framesPut++; if (k < MORPH_FRAMES) { this.putMap(k === 0 ? 9 : k, fr[k]!); put = true; } }
    return put;
  }
  /** The plate's pictures (the distance field, the map grid, the seed table): sent to the GPU ahead of the first frame that draws them (lobule3d.ts). Empty before `ready`. */
  get pictures(): Texture[] {
    if (!this.ready) return [];
    const u = this.mat.uniforms;
    return [u.uIds!.value as Texture, u.uSd!.value as Texture, u.uSeeds!.value as Texture];
  }
  private finishMorph(): void { while (!this.stepMorph(1e9, () => 0)) { /* the rest at once */ } }
  private seedBytes: Uint8Array | null = null;   // (the morph block of the seed table)
  private laidT = -1;
  /** The morphing layout's seeds at m, laid in the seed table (only while it is between the two). */
  private layMorph(m: number): void {
    const d = this.box.data, tex = this.mat.uniforms.uSeeds!.value as DataTexture;
    if (!d || !this.seedBytes || m < 0.0005 || m > 0.9995 || Math.abs(m - this.laidT) < 1e-4) return;
    writeMorph(this.seedBytes, d, m); this.laidT = m; tex.needsUpdate = true;
  }
  set opacity(v: number) { this.mat.uniforms.uOpacity!.value = v; }
  get opacity(): number { return this.mat.uniforms.uOpacity!.value as number; }
  /** The built data (tests). */
  get data(): CellData | undefined { return this.box.data; }
  /** The cells' textures leave the GPU while the Lobule is out of sight (Lobule3D.releaseRasters, audit 10 Dec: about 17 MB were held all the time,
   *  and the budget table did not count them). Their bytes stay here, so three sends them again on the first frame the cells are drawn: no rebuild. */
  releaseGpu(): void { for (const k of CELL_TEXTURES) (this.mat.uniforms[k]!.value as DataTexture).dispose(); }
  dispose(): void {
    this.mesh.geometry.dispose(); this.mat.dispose();
    for (const k of CELL_TEXTURES) (this.mat.uniforms[k]!.value as DataTexture).dispose();
  }
}
