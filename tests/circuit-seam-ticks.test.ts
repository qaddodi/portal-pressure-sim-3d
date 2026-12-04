// THE CIRCUIT'S PALE SEAM LINES (4 Dec 2026, Mohammad: "circuit view has a lot of seams", thin pale lines across the tubes).
// ROOT CAUSE: the tube gives up the share p of a pixel's samples that lie past a junction cut, for the skin to draw (vessels/shaders.ts, a' = a (1 - p) / (1 - p a)).
// The BODY's cuts (an end, a hole: the Anatomy's skins) were counted on the Circuit's map too, where the body's skins are gone (skin/shaders.ts circK, over SKIN_CIRC_SPAN).
// On a blended tube (the cava's veil, a fading tip) the pixels within the overlap pad before such a cut have all their samples past it (p = 1), so they took alpha 0 and
// nothing drew them: a one pixel gap across the tube. The measured one: ILI_IVC_1, body seam u 0.75, a pale line 1.8 rings inside the map's own seam (u 0.875); one
// approved headless run (4 Dec) showed that row bare with every discard painted, and gone from no rule but the alpha.
// THE RULE, held here across EVERY seam of the figure: a set of cuts gives up its samples only as far as its own skin is drawn: the body's by its skin's circK,
// the map's by the map skin's. A twin of the rule (giveUp) is run over every vessel's real cuts, at rest in both views and through the change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, type Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { CircuitSkinSet } from '../src/scene/circuit/skins.ts';
import { SKIN_CIRC_IN, SKIN_CIRC_SPAN } from '../src/scene/vessels/skin/types.ts';
import { SEAM_SAMPLES, VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { SKIN_FS } from '../src/scene/vessels/skin/shaders.ts';
import { block, shaderText } from './shader-text.ts';

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The shader's seamShare for a cut square to the pixel row: `s` the pixel centre's signed distance (px) past the cut. */
const share = (s: number): number => SEAM_SAMPLES.reduce((p, [, oy]) => p + smooth(-0.05, 0.05, s + oy), 0) / SEAM_SAMPLES.length;
/** How much of each skin is drawn at this share of the change (skin/shaders.ts circK): the body's goes over the start, the map's comes in over the end. */
const bodySkin = (sh: number): number => 1 - smooth(0, SKIN_CIRC_SPAN, sh);
const mapSkin = (sh: number, circT: number): number => (circT > 1e-6 ? smooth(SKIN_CIRC_IN, 1, sh) : 0);
/** The twin of main's gSeamP: the samples a pixel `s` px past a cut of kind `kind` gives up, at this share of the change. */
const giveUp = (kind: 'body' | 'map', s: number, sh: number, circT: number): number => share(s) * (kind === 'body' ? bodySkin(sh) : mapSkin(sh, circT));
/** The tube's alpha there (a blended tube at full opacity, the cava's veil on the map). */
const alpha = (a: number, p: number): number => (a * (1 - p)) / Math.max(1 - p * a, 1e-4);

interface Cut { id: string; kind: 'body' | 'map'; u: number }
/** Every cut the figure's tubes carry: the body's ends and holes (Anatomy skins) and the map's ends (Circuit skins), from the live scene. */
let built: { cuts: Cut[]; mapSpan: Map<string, [number, number]> } | null = null;
function allCuts(): { cuts: Cut[]; mapSpan: Map<string, [number, number]> } {
  if (built) return built;
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({});
  try {
    const parent = new Group();
    const set = new CircuitSkinSet({ vessel: (id) => scene.vesselObject(id), make: (mesh) => ({ mesh, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} } as never), add: (o: Object3D) => parent.add(o), remove: (o: Object3D) => parent.remove(o), warn: () => {} });
    set.build();
    const cuts: Cut[] = [], mapSpan = new Map<string, [number, number]>();
    for (const v of NETWORK) {
      const o = scene.vesselObject(v.id);
      if (!o) continue;
      const [b0, b1] = o.skinCut(), [c0, c1] = o.skinCutC();
      if (b0 >= 0) cuts.push({ id: v.id, kind: 'body', u: b0 });
      if (b1 <= 1) cuts.push({ id: v.id, kind: 'body', u: b1 });
      for (const slot of [0, 1] as const) { const [h0, h1] = o.skinHole(slot); if (h1 > h0) cuts.push({ id: v.id, kind: 'body', u: h0 }, { id: v.id, kind: 'body', u: h1 }); }
      if (c0 >= 0) cuts.push({ id: v.id, kind: 'map', u: c0 });
      if (c1 <= 1) cuts.push({ id: v.id, kind: 'map', u: c1 });
      mapSpan.set(v.id, [c0 >= 0 ? c0 : 0, c1 <= 1 ? c1 : 1]);
    }
    return (built = { cuts, mapSpan });
  } finally { scene.dispose(); setSmoothJoins(was); }
}

test('on the Circuit\'s map at rest no body seam leaves a gap in a tube: every body cut the map draws over gives up no sample, so the tube keeps its own alpha (the pale lines)', () => {
  const { cuts, mapSpan } = allCuts();
  const body = cuts.filter((c) => c.kind === 'body');
  assert.ok(body.length >= 40, `the figure has its body seams (${body.length})`);
  const ili = body.find((c) => c.id === 'ILI_IVC_1');
  assert.ok(ili && Math.abs(ili.u - 0.75) < 1e-9, 'the measured one: ILI_IVC_1\'s body seam at u 0.75');
  // the ones the map draws over (inside the tube's own map span): before the fix each was a one pixel gap on a blended tube
  const onMap = body.filter((c) => { const [a, b] = mapSpan.get(c.id)!; return c.u > a && c.u < b; });
  console.log(`body seams on the map's drawn stretch: ${onMap.length} (${onMap.map((c) => `${c.id}@${c.u.toFixed(3)}`).join(' ')})`);
  assert.ok(onMap.some((c) => c.id === 'ILI_IVC_1'), 'ILI_IVC_1\'s body seam lies on the stretch the map draws (below its map seam 0.875)');
  for (const c of onMap) for (let s = -1; s <= 1.0; s += 0.05) {
    const p = giveUp('body', s, 1, 1);
    assert.equal(p, 0, `${c.id} body seam u ${c.u.toFixed(4)}: gives up ${p} of a pixel ${s.toFixed(2)} px past it on the map`);
    assert.equal(alpha(1, p), 1, `${c.id}: the tube keeps its alpha there`);
  }
  // (the old rule, for the record: the pad's pixels past ~0.45 px took alpha 0)
  assert.equal(alpha(1, share(0.6)), 0, 'without the skin\'s presence the pad pixel is clear: the bug this test pins');
});

test('the hand-over still counts each sample once where a skin IS drawn: every body seam in the Anatomy, every map seam on the map at rest', () => {
  const { cuts } = allCuts();
  for (const c of cuts) for (const s of [0.6, 0.9]) {
    const [sh, circT] = c.kind === 'body' ? [0, 0] : [1, 1];
    assert.equal(giveUp(c.kind, s, sh, circT), 1, `${c.kind} seam of ${c.id} u ${c.u.toFixed(4)}: its skin draws the pixel's samples past it`);
  }
  // the map's seams give up nothing in the Anatomy (no map skin there)
  for (const c of cuts.filter((x) => x.kind === 'map')) assert.equal(giveUp('map', 0.9, 0, 0), 0, `${c.id}: no map hand-over in the Anatomy`);
});

test('through the change a tube never gives up more of a pixel than the skin there draws (no frame with a clear line): the share follows each skin\'s own presence', () => {
  for (let sh = 0; sh <= 1.0001; sh += 0.01) for (let s = -1; s <= 1; s += 0.1) {
    const circT = sh;
    const pB = giveUp('body', s, sh, circT), pM = giveUp('map', s, sh, circT);
    assert.ok(pB <= share(s) * bodySkin(sh) + 1e-12, `body at share ${sh.toFixed(2)}`);
    assert.ok(pM <= share(s) * mapSkin(sh, circT) + 1e-12, `map at share ${sh.toFixed(2)}`);
  }
});

test('the shader carries the twin: two sets of cuts, the body\'s share scaled by the body skin\'s circK and the map\'s by the map skin\'s', () => {
  const fs = shaderText(VESSEL_FS);
  const d = block(fs, 'float cutDistU(');
  assert.ok(d.includes('bool map'), 'cutDistU measures one set at a time');
  const main = fs.slice(fs.indexOf('void main() {'));
  for (const w of ['cutDistU(true)', 'cutDistU(false)', '* bodySkinK', '* mapSkinK', 'float bodySkinK = 1.0 - smoothstep(0.0, ', 'float mapSkinK = smoothstep(']) assert.ok(main.includes(w), `main: ${w}`);
  // the body skin's own fade in the Circuit is the same smoothstep over SKIN_CIRC_SPAN (skin/shaders.ts circK), so the twin's bodySkin is the skin's
  assert.ok(shaderText(SKIN_FS).includes('mix(1.0 - smoothstep(0.0, '), 'the skin fades out over the start of the change as the tube\'s share does');
});
