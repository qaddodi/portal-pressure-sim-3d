// An organ's glow mask (glow-fx.ts says how the glow is made): the organ drawn as the organ draws it, one flat weight over its silhouette, for the screen-space blur to turn into a true distance fall-off.
//
// ROOT CAUSE of the stepped look the five stacked hulls (ORGAN_GLOW, removed) gave: a hull fragment has no distance value. Five shells each a flat alpha, however many, are five steps; a hop count's screen derivative
// (e7f98289, reverted) is not a distance beyond the outline's own pixel. The vessels' glow already has a distance by construction (the mask, blurred); the organs now use the very same pipeline, at the same sigma.
//
// The mask draws only what the organ draws (the organ-shader.ts discards, as smooth weights): the organ's own positions (not the outline's pushed hull), the organ's fade, the dive's cutaway window, and the tail fade (`reveal`).
// Premultiplied colour and weight, painted by MAX into the organ glow's own texture (ORGAN_GLOW_LAYER), so two lit organs that overlap never add up.
import { CustomBlending, DoubleSide, MaxEquation, Mesh, OneFactor, ShaderMaterial } from 'three';
import type { CelObject } from '../materials/cel.ts';
import { FADE_UNIFORM_GLSL } from '../materials/shaders.ts';
import { ORGAN_GLOW_LAYER } from '../glow.ts';
import { gate } from '../gate.ts';
import { CUT_DISCARD } from './organ-shader.ts';

// NO ORGAN WEARS A GLOW (Mohammad, 9 Dec 2026, on the iPhone capture of Ascites slide 9 at cde91461, the cirrhotic liver with a white halo: "No need for liver glow anywhere", then
// "Yes no halos anywhere on organs"). An organ keeps its outline when tapped, pinned by a slide's `glow`, `spot` or term, or named by `lapseGlow`; the halo outside the edge is gone, on every
// organ, deck, slide, free play, case and look. (Only the lymph dew's own soft edge glow on the liver stays: disease/weep.ts, docs/approved/lymph-dew.md, he asked for it.)
// ROOT: every organ's glow is made in one place (highlight.ts `OrganPins.glowOf`, through `organMask`), and `glowOf` asks this one gate first: a tap, a slide's pin, a deck link and a lapse
// glow all reach it, so no organ can glow while it answers false (tests/no-organ-glow.test.ts walks every organ and every slide). The earlier per-organ list (the heart and its atrium, 25 Nov)
// is this gate now, for all of them. The mask pipeline stays built but is never fed.
export const ORGANS_TAKE_GLOW = false;
/** Whether an organ (by the organ layer's id) takes a glow when lit: none does. */
export const organTakesGlow = (_id: string): boolean => ORGANS_TAKE_GLOW;

/** The dive's window as organ-shader.ts ORGAN_FS writes it (these two lines are the twin of its `q` and `win`; tests/organ-glow-mask.test.ts holds the two together). */
export const ORGAN_WINDOW_Q = 'vec2 q = vClip.xy / vClip.w - cut.xy;';
export const ORGAN_WINDOW_WIN = 'float win = smoothstep(cut.z, cut.z + 0.3, length(vec2(q.x * cut.w, q.y)));';

/**
 * The mask's vertex and fragment shaders for a part that carries these per-vertex attributes (the part's own, read as the fill reads them).
 *
 * ROOT CAUSE of "the rectum and the esophagus never fade, they draw over the glow" (owner, 2 Dec):
 * the fill and the line fade a part out along its open end by the per-vertex `esoA` (the rectum's end,
 * the esophagus's top on the stomach's pillow) and drop the stomach where the funnel takes over by
 * `cutA` (CUT_DISCARD), but this mask ignored both. It stayed at full weight right to the cut end, so
 * the lay (glow-fx.ts LAY_FS: no halo INSIDE the mask) kept the glow off a stub the fill itself had
 * faded away: a dark end standing on the glow. The mask now takes the part's own alpha (`esoA`, a
 * smooth weight, as the fill's `gl_FragColor.a *= vEsoA`) and drops by the very CUT_DISCARD line, so a
 * part's glow ends where the part does, whatever the part and whatever the view. One builder for every
 * part: a part with an open end gains the fade here by carrying the attribute, nothing is listed
 * (tests/organ-glow-mask.test.ts, tests/open-end-fade.test.ts).
 */
export const organMaskVs = (esoA: boolean, cutA: boolean): string => /* glsl */ `varying vec4 vClip;
varying float vU;
${esoA ? 'attribute float esoA;\nvarying float vEsoA;\n' : ''}${cutA ? 'attribute float cutA;\nvarying float vCut;\n' : ''}void main() {
  vU = uv.x;
${esoA ? '  vEsoA = esoA;\n' : ''}${cutA ? '  vCut = cutA;\n' : ''}  vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vClip = c;
  gl_Position = c;
}`;

export const organMaskFs = (esoA: boolean, cutA: boolean): string => /* glsl */ `${FADE_UNIFORM_GLSL}
uniform vec3 hiColor;   // the organ's own highlight colour (the outline's: layer.ts), shared with its ink so a look change reaches it
uniform float amt;      // the pick's eased weight, 0..1
uniform float reveal;   // the tail fade (organ-shader's ink: frontOut), a soft front a tenth of the length
uniform vec4 cut;       // the dive's window, one for every organ (layer.ts ORGAN_CUT)
varying vec4 vClip;
varying float vU;
${esoA ? 'varying float vEsoA;\n' : ''}${cutA ? 'varying float vCut;\n' : ''}void main() {
  ${ORGAN_WINDOW_Q}
  ${ORGAN_WINDOW_WIN}
${cutA ? `  ${CUT_DISCARD}\n` : ''}  float tail = clamp((reveal * 1.1 - vU) / 0.1, 0.0, 1.0);
  float w = amt * clamp(fade, 0.0, 1.0) * win * tail${esoA ? ' * vEsoA' : ''};
  gl_FragColor = vec4(hiColor * w, w);
}`;

/** The mask of a part with neither attribute (and the common prefix every variant shares). */
export const ORGAN_MASK_VS = organMaskVs(false, false);
export const ORGAN_MASK_FS = organMaskFs(false, false);
/** Every variant a part can ask for (esoA, cutA): the stand-ins compile each under the splash (materials/prototypes.ts). */
export const ORGAN_MASK_VARIANTS: readonly (readonly [boolean, boolean])[] = [[false, false], [true, false], [false, true], [true, true]];

/** What the mask is drawn with (the program stand-in, materials/prototypes.ts, wears the same): both faces, MAX into the mask, no depth. */
export const ORGAN_MASK_FLAGS = { side: DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor } as const;

/** The mask's programs, compiled by the GLSL compile test (src/debug/gl-auto.ts reads GL_PROGRAMS of glow-fx.ts; scripts/glsl-compile-list.mjs lists this one). */
export const GL_PROGRAMS = ORGAN_MASK_VARIANTS.map(([e, c]) => ({
  name: `organ glow mask${e ? ' esoA' : ''}${c ? ' cutA' : ''}`, vs: organMaskVs(e, c), fs: organMaskFs(e, c),
}));

/** The organ's mask mesh: the organ's own geometry, the organ's own fade, window, tail and highlight colour (the same uniform objects, so nothing is copied and nothing can drift), on the organ glow's layer. Hidden until lit. */
export function organMask(id: string, o: CelObject): Mesh {
  const geo = o.toonMesh.geometry, esoA = !!geo.getAttribute('esoA'), cutA = !!geo.getAttribute('cutA');
  const mat = new ShaderMaterial({ name: 'organ glow mask', vertexShader: organMaskVs(esoA, cutA), fragmentShader: organMaskFs(esoA, cutA), ...ORGAN_MASK_FLAGS,
    uniforms: { fade: o.toon.uniforms.fade!, cut: o.toon.uniforms.cut!, reveal: o.ink.uniforms.reveal!, hiColor: o.ink.uniforms.hiColor!, amt: { value: 0 } } });
  const m = new Mesh(geo, mat);
  m.frustumCulled = false; gate(m, 0); m.name = `highlight/glow/${id}`;
  m.raycast = () => {};
  m.layers.set(ORGAN_GLOW_LAYER);   // (not the figure's passes: the organ glow's own mask pass draws it)
  return m;
}

