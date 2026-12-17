// Program stand-ins (L3, 21 Nov): one hidden one-triangle object for each material recipe the scene graph does not hold at boot, so the warm-up (Stage, before the first frame) compiles every program the
// figure can ever ask for under the splash, and nothing compiles after the cover has lifted. three.js shares one program between materials with the same shader text, defines and flags
// (materials/program-key.ts), so a stand-in that wears the same shaders and the same flags as the real material compiles the real one's program. Every stand-in takes its shaders from the module that
// makes the real material and its flags from a constant that module exports and uses itself (RESISTOR_FLAGS, JET_INK_FLAGS, HALO_FLAGS), or is the real class, so a change to
// either side reaches both. tests/program-warm.test.ts holds the rest: every program the scene can reach once fully built is either on the boot graph, a stand-in, or named there as not compiled here.
//
// The micro views are not stand-ins: the scene constructs them under the splash with no geometry (scene.ts constructMicro), which makes every one of their materials the real ones.
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, Points, ShaderMaterial, Vector3 } from 'three';
import type { Material } from 'three';
import type { CelObject, CelShared } from './cel.ts';
import { RES_FS, RES_VS, RESISTOR_FLAGS } from '../circuit/resistors.ts';
import { GHOST_FLAGS, GHOST_FS, GHOST_VS, JET_INK_FLAGS, JET_INK_FS, JET_INK_VS } from '../disease/bleed.ts';
import { HALO_FLAGS } from '../highlight.ts';
import { STRAND_LINES_FS, STRAND_LINES_VS } from '../lobule/strands.ts';
import { STRAND_LINES_FLAGS } from '../lobule/strand-flags.ts';
import { ORGAN_PRE_FLAGS, ORGAN_PRE_VARIANTS, organPreFs, organPreVs } from '../organs/organ-shader.ts';
import { ORGAN_MASK_FLAGS, ORGAN_MASK_VARIANTS, organMaskFs, organMaskVs } from '../organs/glow-mask.ts';
import { GL_PROGRAMS as WEEP_PROGRAMS, WEEP_FLAGS } from '../disease/weep.ts';

/** One triangle with the attributes any of these shaders declares (a program's compile reads none of them).
 *  Whether it has a NORMAL is part of the program's key (three's vertexNormals), so a stand-in carries a normal only when the real geometry does
 *  (`normal: false` for the Circuit's resistor ribbons and the Lobule's strand lines: a stand-in with one compiled a program the real one never used, 3 Dec). */
const triangle = (extra: readonly [string, number][] = [], o: { normal?: boolean } = {}): BufferGeometry => {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  if (o.normal !== false) g.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  for (const [name, size] of extra) g.setAttribute(name, new Float32BufferAttribute(new Array<number>(3 * size).fill(0), size));
  return g;
};

/** The recipes, each as a hidden object: its name says which material it stands in for. */
export function programPrototypes(shared: CelShared): Group {
  const root = new Group();
  root.name = 'program-prototypes';
  root.visible = false;
  const add = (name: string, geometry: BufferGeometry, material: Material, points = false): void => {
    const o = points ? new Points(geometry, material) : new Mesh(geometry, material);
    o.name = `prototype/${name}`; o.frustumCulled = false;
    root.add(o);
  };
  // the Circuit's resistor ribbons (made when the Circuit first opens)
  add('circuit resistors', triangle([['aA', 3], ['aB', 3], ['aS', 2]], { normal: false }),
    new ShaderMaterial({ name: 'circuit resistors', vertexShader: RES_VS, fragmentShader: RES_FS, ...RESISTOR_FLAGS, uniforms: {} }));
  // an organ's glow mask (made when an organ is first lit: organs/glow-mask.ts)
  // (one per variant: a part with an open end carries esoA, the placed stomach cutA; glow-mask.ts organMaskVs)
  for (const [esoA, cutA] of ORGAN_MASK_VARIANTS) {
    const name = `organ glow mask${esoA ? ' esoA' : ''}${cutA ? ' cutA' : ''}`;
    add(name, triangle([...(esoA ? [['esoA', 1] as [string, number]] : []), ...(cutA ? [['cutA', 1] as [string, number]] : [])]),
      new ShaderMaterial({ name: 'organ glow mask', vertexShader: organMaskVs(esoA, cutA), fragmentShader: organMaskFs(esoA, cutA), ...ORGAN_MASK_FLAGS, uniforms: {} }));
  }
  // a gut part's depth pass (organs/layer.ts: made with the part, by which of esoA and cutA its geometry carries)
  for (const [esoA, cutA] of ORGAN_PRE_VARIANTS) {
    add(`organ gut depth${esoA ? ' esoA' : ''}${cutA ? ' cutA' : ''}`, triangle([...(esoA ? [['esoA', 1] as [string, number]] : []), ...(cutA ? [['cutA', 1] as [string, number]] : [])]),
      new ShaderMaterial({ name: 'organ gut depth', vertexShader: organPreVs(esoA, cutA), fragmentShader: organPreFs(cutA), ...ORGAN_PRE_FLAGS, uniforms: {} }));
  }
  // the bleed jet's ink (made when a bleed first shows; its fill is the device toon the scene holds)
  add('bleed jet ink', triangle([['tang', 3], ['ik', 1]]), new ShaderMaterial({ name: 'bleed jet ink', vertexShader: JET_INK_VS, fragmentShader: JET_INK_FS, ...JET_INK_FLAGS, uniforms: {} }));
  // the bleed jet's see-through copy in the vessels' pass (made with the jet)
  add('bleed jet ghost', triangle([['tang', 3], ['ik', 1]]), new ShaderMaterial({ name: 'bleed jet ghost', vertexShader: GHOST_VS, fragmentShader: GHOST_FS, ...GHOST_FLAGS, uniforms: {} }));
  // the Lobule's strand lines (made when the first plate brings their centre lines, after the splash: strand-lines.ts;
  // their shaders live in strands.ts, which the boot loads anyway, so that module stays lazy)
  add('lobule strand lines', triangle([['aN', 2], ['aS', 3], ['aC', 3]], { normal: false }),
    new ShaderMaterial({ name: 'lobule strand lines', vertexShader: STRAND_LINES_VS, fragmentShader: STRAND_LINES_FS, ...STRAND_LINES_FLAGS, uniforms: {} }));
  // the liver's lymph weeping (disease/weep.ts: made when the liver is first bound, the first frame after the splash): the dew and the runners' trails; their geometries
  // carry no normal
  for (const p of WEEP_PROGRAMS) add(p.name, triangle([], { normal: false }), new ShaderMaterial({ name: p.name, vertexShader: p.vs, fragmentShader: p.fs, ...WEEP_FLAGS, uniforms: {} }));
  return root;
}

/** The spleen's normal-range ring (made when it is first shown): the organ's own ink shaders, blended and drawn on the back faces. The organs arrive after their
 *  geometry and art files do, so these are added to the stand-ins then (scene.ts organsBuilt), and the warm-up that waits for the organs compiles them with the organs' own programs. */
export function addOrganHalos(root: Group, organs: readonly CelObject[]): void {
  const seen = new Set(root.children.filter((c) => c.name.startsWith('prototype/organ halo')).map((c) => c.userData.key as string));
  for (const o of organs) {
    // (the highlight's spleen ring takes the ink's shaders and its defines (INK_EDGE), scene/highlight.ts: the stand-in compiles the same program)
    const key = o.ink.vertexShader + '\u0000' + o.ink.fragmentShader + '\u0000' + JSON.stringify(o.ink.defines ?? {});
    if (seen.has(key)) continue;
    seen.add(key);
    const m = new Mesh(triangle(), new ShaderMaterial({
      name: 'organ halo', vertexShader: o.ink.vertexShader, fragmentShader: o.ink.fragmentShader, defines: { ...o.ink.defines }, ...HALO_FLAGS, uniforms: {},
    }));
    m.name = `prototype/organ halo ${o.tone}`; m.frustumCulled = false; m.userData.key = key;
    root.add(m);
  }
}
