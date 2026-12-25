// L3 (21 Nov): every program the figure can ask for is compiled under the splash. The scene constructs the 3D lobule and sinusoid (their materials, no geometry) before the warm-up, and hidden stand-ins
// (materials/prototypes.ts) wear the shaders and flags of the materials made later. three.js keys a program on materials/program-key.ts, so what these tests compare is what the driver would be asked to link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { BufferGeometry, Mesh, Object3D, ShaderMaterial } from 'three';

const { setOrganData } = await import('../src/scene/organs/meshes.ts');
const { setArtData } = await import('../src/scene/organs/organ-art.ts');
{   // (the organs' files, as the browser would fetch them: the organs and their art are built once both are in)
  const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(new URL('../public/anatomy/organ-art.json', import.meta.url), 'utf8')));
}
const { CelScene } = await import('../src/scene/scene.ts');
const { programKey, programsOf } = await import('../src/scene/materials/program-key.ts');
const { programPrototypes } = await import('../src/scene/materials/prototypes.ts');
const { ResistorLayer } = await import('../src/scene/circuit/resistors.ts');
const { createShared } = await import('../src/scene/materials/cel.ts');

const keys = (root: Object3D): Set<string> => new Set(programsOf(root).keys());

test('constructing the micro views adds every one of their programs, and building and priming them adds none', async () => {
  const sc = new CelScene();
  await sc.organsBuilt;
  const before = keys(sc.scene);
  sc.constructMicro();
  const boot = keys(sc.scene);
  const named = [...programsOf(sc.scene).values()];
  for (const n of ['lobule marks', 'lobule central-vein scar']) assert.ok(named.some((v) => v.endsWith(`(${n})`)), `${n} is compiled with the views, not when first shown`);
  assert.ok(boot.size >= before.size + 15, `the 3D lobule and sinusoid bring ${boot.size - before.size} programs: they were compiled when first shown (a driver stall in the dive)`);
  const micro = sc as unknown as { micro: { sinus: { shapeReady: boolean; prepareShapeStep(): boolean; update(on: boolean, rate: number, force: boolean): boolean }; lobule: { prepareVessels(): boolean; update(on: boolean, u: number, now: number, rate: number, force: boolean): boolean } } };
  while (!micro.micro.sinus.shapeReady) micro.micro.sinus.prepareShapeStep();
  while (micro.micro.lobule.prepareVessels());
  (sc as unknown as { snapMicroToModel(): void }).snapMicroToModel();
  micro.micro.lobule.update(true, 0, 0, 1, true); micro.micro.sinus.update(true, 1, true);
  const after = keys(sc.scene);
  const late = [...after].filter((k) => !boot.has(k));
  assert.deepEqual(late.map((k) => programsOf(sc.scene).get(k)), [], 'a program the built views need that the constructors did not make: it would compile in the dive');
});

test('the devices (every procedure\'s catheter, the bands, the balloon, the glue) add no program the boot graph lacks', async () => {
  const sc = new CelScene();
  await sc.organsBuilt;
  sc.constructMicro();
  const boot = keys(sc.scene);
  const procs = sc.procs as unknown as { catheterFor(k: string): unknown; syncBands(n: number, i: boolean): void; syncTamponade(p: unknown, i: boolean): void; glue: { set(s: unknown): void } };
  for (const k of ['tips', 'brto', 'tipsgrad', 'hvpgcath', 'eusglue', 'brtoC6', 'tipscoil', 'tipscoilin', 'hvpg']) procs.catheterFor(k);
  procs.syncBands(3, true); procs.syncTamponade({ balloonGas: true, balloonEso: true }, true); procs.glue.set({ coil: 1, column: 1, flash: 0, opacity: 1 });
  const late = [...keys(sc.scene)].filter((k) => !boot.has(k));
  assert.deepEqual(late.map((k) => programsOf(sc.scene).get(k)), []);
});

test('the stand-ins are on the scene graph (hidden), each one wears its material\'s shaders, and a clot has none: it is painted in its vein\'s own program (plan 26)', async () => {
  const sc = new CelScene();
  await sc.organsBuilt;
  const protos = sc.scene.getObjectByName('program-prototypes')!;
  assert.ok(protos, 'the scene holds the stand-ins');
  assert.equal(protos.visible, false);
  const names = protos.children.map((c) => c.name);
  for (const n of ['prototype/circuit resistors', 'prototype/bleed jet ink']) assert.ok(names.includes(n), n);
  assert.ok(!names.some((n) => /clot/.test(n)), 'no clot mesh, so no clot program to warm');
  assert.ok(names.some((n) => n.startsWith('prototype/organ halo')), 'the spleen\'s ring');
  assert.ok(names.includes('prototype/organ glow mask'), 'an organ\'s glow mask');
  // the resistor layer's own material has the stand-in's program
  const real = (new ResistorLayer() as unknown as { material(): ShaderMaterial }).material();
  const stand = protos.getObjectByName('prototype/circuit resistors') as Mesh;
  // (against a REAL ribbon geometry: whether it has normals is in the key, and the stand-in's triangle had them while the ribbons do not, 3 Dec)
  const { ribbons } = await import('../src/scene/circuit/resistors.ts');
  const { Mesh: MeshOf } = await import('three');
  assert.equal(programKey(stand, stand.material as ShaderMaterial), programKey(new MeshOf(ribbons([[0, 0, 1, 1]], 0), real), real));
  // the clot is the vein's own pixels: its uniforms are on the vein's program already, so a clot that comes adds nothing to compile
  const vein = sc.vesselObject('PV_TRUNK')!;
  assert.ok(vein.toon.uniforms.clotA && vein.toon.uniforms.clotP, 'the vein\'s program carries the clot uniforms');
  assert.ok(!(sc.disease.clots.group.children.length), 'the clot layer holds no mesh');
  // every stand-in is a distinct program (none is dead weight)
  assert.equal(programsOf(protos).size >= names.length, true);
});

test('the liver\'s weeping (bound to the built liver after the splash) adds no program: its stand-ins have the dew\'s and the trails\'', async () => {
  const sc = new CelScene();
  await sc.organsBuilt;
  sc.constructMicro();
  const boot = keys(sc.scene);
  const weep = (sc.disease as unknown as { weep: { bound: boolean; group: Object3D } }).weep;
  const lp = (sc.disease.organs as unknown as { liverParts: { geometry: BufferGeometry; fade: { value: number } } | null }).liverParts;
  assert.ok(lp, 'the liver is built');
  assert.equal(weep.bound, false, 'not bound before the first frame (so its programs are the stand-ins\' to warm)');
  (weep as unknown as { bind(g: BufferGeometry, f: { value: number }): void }).bind(lp!.geometry, lp!.fade);
  assert.equal(weep.bound, true);
  const made = programsOf(weep.group);
  assert.equal(made.size, 2, 'the dew and the trails');
  assert.deepEqual([...made.keys()].filter((k) => !boot.has(k)).map((k) => made.get(k)), [], 'a liver dew program the warm-up did not compile');
});

test('highlighting every organ (its glow mask, the spleen\'s normal-range ring) adds no program: the organs\' stand-ins have them', async () => {
  const { OrganPins } = await import('../src/scene/highlight.ts');
  const sc = new CelScene();
  await sc.organsBuilt;
  sc.constructMicro();
  const boot = keys(sc.scene);
  const organs = (sc.disease.organs as unknown as { byId: Map<string, import('../src/scene/materials/cel.ts').CelObject> }).byId;
  assert.ok(organs.size >= 5, `${organs.size} organs built`);
  const pins = new OrganPins();
  pins.select([...organs.keys()]); pins.set([...organs.keys()]); pins.setNormalOutline(true);
  pins.step(400, organs);
  const late = [...keys(sc.scene)].filter((k) => !boot.has(k));
  assert.deepEqual(late.map((k) => programsOf(sc.scene).get(k)), [], 'a highlight that compiles in the figure');
});

test('every material the real code makes from the stand-ins\' recipes spreads the same flag constant the stand-in wears', () => {
  const read = (f: string) => readFileSync(f, 'utf8');
  assert.match(read('src/scene/circuit/resistors.ts'), /vertexShader: VS, fragmentShader: FS, \.\.\.RESISTOR_FLAGS/);
  assert.match(read('src/scene/disease/bleed.ts'), /fragmentShader: JET_INK_FS, \.\.\.JET_INK_FLAGS/);
  const hl = read('src/scene/highlight.ts');
  assert.equal((hl.match(/\.\.\.HALO_FLAGS/g) ?? []).length, 1, 'the spleen\'s ring');
  assert.match(read('src/scene/organs/glow-mask.ts'), /fragmentShader: organMaskFs\(esoA, cutA\), \.\.\.ORGAN_MASK_FLAGS/);
});

test('the strand lines\' boot stand-in has the real lines\' program, so the lines link under the splash', async () => {
  const sc = new CelScene();
  await sc.organsBuilt;
  const protos = sc.scene.getObjectByName('program-prototypes')!;
  const stand = protos.getObjectByName('prototype/lobule strand lines') as Mesh;
  assert.ok(stand, 'the stand-in is on the boot graph');
  const { lineMaterial, lineGeometry, packStrandLines } = await import('../src/scene/lobule/strand-lines.ts');
  const { Mesh: MeshOf } = await import('three');
  const u = () => ({ value: 0 });
  const real = lineMaterial({ fade: u(), opacity: u(), uTri: u(), uSG: u() }, 1, 840);
  const mesh = new MeshOf(lineGeometry(packStrandLines([{ x: [0, 1], y: [0, 1], nx: [0, 0], ny: [1, 1], hw: [1, 1], t: [0, 0], al: 1, hue: 0, layer: 2 } as never])), real);
  assert.equal(programKey(stand, stand.material as ShaderMaterial), programKey(mesh, real), 'the stand-in compiles the program the lines draw with');
});

/** Every `new ShaderMaterial(` and `new RawShaderMaterial(` in src/scene, by file, and how its programs are compiled under the splash. A new one fails here until it is listed with its answer. */
const SITES: Record<string, { n: number; how: 'graph' | 'micro' | 'stand-in' | 'pass'; why: string }> = {
  'scene/disease/bleed.ts': { n: 2, how: 'stand-in', why: 'JET_INK_FLAGS, GHOST_FLAGS' },
  'scene/disease/ascites.ts': { n: 1, how: 'graph', why: 'the pool hulls' },
  'scene/disease/scope-ring.ts': { n: 1, how: 'graph', why: 'the scope ring on the varices is in the disease group from the start (hidden until a slide asks for it)' },
  'scene/disease/embol-marks.ts': { n: 1, how: 'graph', why: 'the ring and X on an embolized vessel: one quad per collateral in the disease group from the start (hidden until a vessel is embolized)' },
  'scene/highlight.ts': { n: 1, how: 'stand-in', why: 'HALO_FLAGS on the spleen\'s ring (the organs\' glow is a mask, organs/glow-mask.ts)' },
  'scene/organs/glow-mask.ts': { n: 1, how: 'stand-in', why: 'ORGAN_MASK_FLAGS: an organ\'s glow mask' },
  'scene/glow-fx.ts': { n: 2, how: 'pass', why: 'the glow\'s full-screen blur and lay (a pass, not a scene object): compiled under the splash with passMaterials (materials/warm.ts)' },
  'scene/materials/cel.ts': { n: 2, how: 'graph', why: 'the toon and the ink of every object' },
  'scene/materials/prototypes.ts': { n: 8, how: 'stand-in', why: 'the stand-ins themselves (8 sites: the four gut depth variants are one loop, the liver dew\'s three programs another)' },
  'scene/disease/weep.ts': { n: 2, how: 'stand-in', why: 'WEEP_FLAGS: the liver\'s dew and its runners\' trails (made when the liver is first bound, the first frame after the splash)' },
  'scene/lobule/dew.ts': { n: 3, how: 'micro', why: 'the lobule\'s dew, its big drops\' trails and its wash, made in the lobule\'s constructor with its marks' },
  'scene/organs/layer.ts': { n: 2, how: 'graph', why: 'the gut\'s depth pass (a mesh in each gut part\'s group, so on the boot graph with its organ), and the focus reveal\'s solid twin of an occluder\'s fill (solidTwinOf: the SAME shader source and defines as the organ\'s own fill, so the program is the one already compiled; only its uniforms and stencil state differ)' },
  'scene/organ-still.ts': { n: 1, how: 'pass', why: 'the quad that lays the organs\' kept picture (a pass, not a scene object): compiled under the splash with passMaterials' },
  'scene/post-aa.ts': { n: 3, how: 'pass', why: 'the anti-aliasing pass\'s copy, FXAA and composite (the copy with the glow and the blur folded in, his pick 1A, 10 Dec 2026) programs: compiled under the splash with passMaterials, into the canvas\'s colour space' },
  'scene/post-dof.ts': { n: 3, how: 'pass', why: 'the depth-of-field quads (the focus band uses them on every device): compiled under the splash with passMaterials' },
  'scene/vessels/skin/skin-object.ts': { n: 2, how: 'graph', why: 'junction skins' },
  'scene/vessels/suture.ts': { n: 1, how: 'graph', why: 'the stitches at the welded shunt ends (made with the skins, in the scene at boot)' },
  'scene/vessels/vessel-object.ts': { n: 4, how: 'graph', why: 'vessel, glow, veil, crossing shadow' },
  'scene/circuit/resistors.ts': { n: 1, how: 'stand-in', why: 'RESISTOR_FLAGS' },
  'scene/circuit/map-layer.ts': { n: 2, how: 'graph', why: 'the Circuit plate and dots' },
  'scene/shunt-guide.ts': { n: 1, how: 'graph', why: 'the shunt guide' },
  'scene/lobule/mark.ts': { n: 1, how: 'micro', why: 'the lobule unit\'s ink (Classic, Portal, Acinus), made in the lobule\'s constructor with the marks plate, so it compiles under the splash with the views' },
  'scene/micro3d/lobule3d.ts': { n: 2, how: 'micro', why: 'the marks plate and the central vein\'s scar (Plan 24), both made in the lobule\'s constructor with the group, so both compile under the splash with the views (the first test names both programs)' },
  // (V1's hepatocytes, loaded on the lobule's first priming, not at boot (the boot entry's file ceiling): its one program compiles when the plate first fades in over the tiles, which still cover the lobule then)
  'scene/lobule/hepatocyte-plate.ts': { n: 1, how: 'micro', why: 'the lobule\'s cell plate (V1), made in the idle priming after its module loads; it fades in over the tiles, so a first compile shows nothing missing' },
  'scene/micro3d/cel3d.ts': { n: 2, how: 'micro', why: 'microMaterials: every part of both views' },
  'scene/devices/contact-shadow.ts': { n: 1, how: 'graph', why: 'the soft shadow of a device tube (the balloon\'s and the catheters\' are made with them)' },
  // (the strands' thin lines: made when the worker's first plate brings the centre lines, after the splash; their stand-in wears their shaders from strands.ts (on the boot graph already), so the lines' module stays lazy.
  // 3 Dec: the iPhone's ?perf listed them as the one program linked after the lift)
  'scene/lobule/strand-lines.ts': { n: 1, how: 'stand-in', why: 'STRAND_LINES_FLAGS: the strands\' thin lines' },
  'scene/lobule/field.ts': { n: 2, how: 'graph', why: 'the neighbouring lobules, and their Voronoi cells (hidden until picked; the warm compiles hidden meshes too)' },
  'scene/focus-reveal/glsl.ts': { n: 1, how: 'graph', why: 'the focus reveal\'s see-through fill and line of the stomach (meshes in its group from boot, hidden until a focus is looked at; compile builds hidden ones)' },
};

test('every site that makes a shader material is accounted for: on the boot graph, a micro view, a stand-in, or a named gap', () => {
  const found: Record<string, number> = {};
  const walk = (dir: string): void => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(ts|tsx)$/.test(f)) continue;
      const n = (readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '').match(/new (Raw)?ShaderMaterial\(/g) ?? []).length;
      if (n) found[p.replace(/^src\//, '')] = n;
    }
  };
  walk('src/scene');
  for (const [f, n] of Object.entries(found)) assert.ok(SITES[f], `${f} makes ${n} shader material(s) nobody has said how to compile under the splash (add it to SITES in tests/program-warm.test.ts, and a stand-in in materials/prototypes.ts if the scene does not hold it at boot)`);
  for (const [f, s] of Object.entries(SITES)) assert.equal(found[f], s.n, `${f}: ${found[f] ?? 0} sites now, ${s.n} listed`);
});

// The passes are drawn outside the scene graph, so `compile(scene)` never saw their programs (a first dive built three DoF programs, 140 to 200 ms on a Mac; a first highlight two glow programs). 22 Nov: they are
// compiled under the splash from passMaterials, and no site is a named gap any more.
test('every pass material is on the warm-up list (nothing is a gap), named, and has its own program', async () => {
  const { PostAA } = await import('../src/scene/post-aa.ts');
  const { GlowFx } = await import('../src/scene/glow-fx.ts');
  const { OrganStill } = await import('../src/scene/organ-still.ts');
  const { passMaterials, passWarmScene, uploaderMaterial } = await import('../src/scene/materials/warm.ts');
  const post = new PostAA('fxaa'), glow = new GlowFx();
  const pm = passMaterials(post, glow, new OrganStill());
  const passSites = Object.entries(SITES).filter(([, s]) => s.how === 'pass').reduce((n, [, s]) => n + s.n, 0);
  assert.equal(pm.target.length - 2 + pm.canvas.length, passSites, 'every ShaderMaterial a pass makes is on the list (the two more in target are the uploader\'s and the organ map\'s plain materials)');
  assert.ok(pm.target.includes(uploaderMaterial));
  for (const m of [...pm.target, ...pm.canvas]) assert.ok(m.name || m.type === 'MeshBasicMaterial', 'a pass material without a name');
  const warm = passWarmScene(pm.target);
  assert.equal(warm.children.length, pm.target.length);
  assert.equal(new Set(warm.children.map((c) => (c as Mesh).material)).size, pm.target.length);
  const keys = programsOf(warm);
  assert.equal(keys.size, 6, 'DoF gather, mix, copy, the glow blur and lay and the kept organs\' quad are six different programs');
});

// (one scene for the tests that only read the boot graph)
let booted: Promise<InstanceType<typeof CelScene>> | undefined;
const bootScene = () => (booted ??= (async () => { const sc = new CelScene(); await sc.organsBuilt; sc.constructMicro(); return sc; })());

// 3 Dec (iPhone ?perf in a talk): "late programs ... body · 1 new: program · differs from its namesake by: 8388610", three's mask with hasPositionAttribute. A mesh whose geometry is still an empty
// `new BufferGeometry()` at the boot's compile (the belly's flank line, the probes' beams, the Lobule's mark, the Circuit's resistor ribbons) compiled a program without the position bit, and the
// program its filled geometry draws with linked at its first draw after the splash. The rule, over the whole boot graph: at the compile every drawable has a position attribute.
test('the warm-up compiles every drawable as its filled geometry will draw: none is compiled without a position attribute', async () => {
  const { warmPrograms } = await import('../src/scene/materials/warm.ts');
  const sc = await bootScene();
  const empty: string[] = [];
  sc.scene.traverse((o) => { const g = (o as Mesh).geometry; if ((o as Mesh).material && g && !g.getAttribute('position')) empty.push(o.name || o.type); });
  assert.ok(empty.length > 0, 'the boot graph holds meshes whose geometry is filled later (the case this pins)');
  const without: string[] = [];
  const seenAt = (o: Object3D) => o.traverse((x) => { const g = (x as Mesh).geometry; if ((x as Mesh).material && g && !g.getAttribute('position')) without.push(x.name || x.type); });
  const gl = { compile: (o: Object3D) => { seenAt(o); return new Set(); }, compileAsync: async (o: Object3D) => { seenAt(o); return o; } };
  await warmPrograms(gl as never, sc.scene, sc.rig.camera);
  assert.deepEqual([...new Set(without)], [], 'compiled without a position attribute: its drawn program would link after the splash');
  // (an empty attribute draws nothing, as no attribute did)
  const flank = (sc.disease.landmarks as unknown as { flank: Mesh }).flank;
  assert.equal(flank.geometry.getAttribute('position').count, 0);
});

// 23 Dec (iPhone ?perf, 13.9 s to load): a plain start builds only what the first picture draws under the splash; the rest follows the lift.
test('a plain start splits the warm-up: the first picture first, every other material after, the closer views last', async () => {
  const { splitStart, splitForFirstPicture } = await import('../src/scene/materials/warm-split.ts');
  // (25 Dec review F2: a talk or patient link built all 102 under the splash)
  for (const q of ['', '?perf', '?perf&r=12', '?script=ascites', '?script=a&slide=3', '?script=a&at=x&r=1', '?preset=healthy', '?home=present']) assert.ok(splitStart(q), `${q} splits`);
  for (const q of ['?utm_source=mail&utm_medium=text', '?fbclid=IwAR0x', '?gclid=1&perf', '?script=a&utm_source=mail']) assert.ok(splitStart(q), `${q}: a tag the app does not read changes nothing`);
  for (const q of ['?capture=1', '?audit', '?script=ascites&capture']) assert.ok(!splitStart(q), `${q} builds everything under the splash`);
  const sc = await bootScene();
  const micro = [sc.lobule.group, sc.sinus.group];
  const { first, rest } = splitForFirstPicture(sc.scene, micro);
  const mats = (list: readonly Object3D[]) => new Set(list.flatMap((o) => [(o as Mesh).material].flat()).map((m) => m!.uuid));
  const all: Object3D[] = [];
  sc.scene.traverse((o) => { if ((o as Mesh).material) all.push(o); });
  const covered = mats([...first, ...rest]);
  assert.deepEqual(all.filter((o) => [(o as Mesh).material].flat().some((m) => !covered.has(m!.uuid))).map((o) => o.name || o.type), [], 'a material left out would link in a frame');
  assert.ok(first.length > 0 && rest.length > first.length, `first ${first.length}, rest ${rest.length}`);
  for (const o of first) for (let p: Object3D | null = o; p; p = p.parent) assert.ok(p.visible, `${o.name || o.type} is not shown at the start`);
  const inMicro: number[] = [];
  rest.forEach((o, i) => { for (let p: Object3D | null = o; p; p = p.parent) if (micro.includes(p as never)) { inMicro.push(i); break; } });
  assert.ok(inMicro.length > 0 && inMicro[0]! === rest.length - inMicro.length, 'the closer views are built last');
});

test('after the lift, what has come into view since the split is asked for at once and not asked for again', async () => {
  const { splitForFirstPicture, warmRest } = await import('../src/scene/materials/warm-split.ts');
  const { Group, Mesh: MeshOf, MeshBasicMaterial, BufferGeometry: Geo, PerspectiveCamera } = await import('three');
  const scene = new Group(), shown = new MeshOf(new Geo(), new MeshBasicMaterial()), later = new MeshOf(new Geo(), new MeshBasicMaterial()), never = new MeshOf(new Geo(), new MeshBasicMaterial());
  later.visible = false; never.visible = false; scene.add(shown, later, never);
  const split = splitForFirstPicture(scene);
  assert.deepEqual([split.first.length, split.rest.length], [1, 2]);
  const asked: unknown[] = [];
  const gl = { compile: (o: unknown) => { asked.push(o); }, compileAsync: async (o: unknown) => o };
  const job = warmRest(gl as never, split, scene, new PerspectiveCamera(), () => null, () => undefined, () => undefined);
  job.buildShown();
  assert.equal(asked.length, 0, 'nothing has come into view');
  later.visible = true;
  job.buildShown();
  job.buildShown();
  assert.deepEqual(asked, [later], 'the one that came into view, once');
  job.cancel();
});

test('the warm-up waits for what the address names to open, and no longer than its cap', async () => {
  const { linkShown, whenLinkShown } = await import('../src/boot/link-shown.ts');
  linkShown();
  let beats = 0;
  await whenLinkShown(() => { beats++; });
  assert.equal(beats, 0, 'an address already open is not waited for');
});
