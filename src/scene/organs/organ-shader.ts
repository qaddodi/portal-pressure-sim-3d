// The organs' own fill: the original's three-tone organ painter (the #og-<organ> gradient, the og-vol radial, the inner shade strokes s1..s3 and the top-left rim light),
// laid at the organ layer's opacity over whatever is behind (atlas-look-plan.md 2.5 and 2.6; the visual review's 2.1 to 2.4). layer.ts blends the organs in the original's order,
// each once per pixel, so they show through each other as the original's groups do. Plain strings so the tests can read them without a GPU.
import { FADE_GLSL, INK_RIM_GLSL } from '../materials/shaders.ts';
import { CEL_LIGHT_UNIT } from '../cel-glsl.ts';
import { RIM_SPECK } from './rim-profile.ts';
import { DEPTH_DARK, FOAM_HALF, FOAM_K, MOUND, MOUND_HALF, POOL_BANDS, RIPPLE_AMP, RUN_POINTS, WINDOW_K, WINDOW_PAD, WINDOW_SOFT } from './pool-level.ts';
import { SEE_DECL } from '../organ-veil/glsl.ts';
import { FOCUS_REVEAL_DECL } from '../focus-reveal/glsl.ts';
import { CORE_K, EDGE_PX, INFARCT_GLSL, LINE_A, RIM_K, RIM_W } from './infarct.ts';

const num = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(n));

/** The soft light of Organ depth: the one WORLD light (cel-style.ts LIGHT), as a unit vector; n.L is taken with the normal in world axes (vNw), so the camera never changes it. */
const ORGAN_LIGHT = CEL_LIGHT_UNIT;

export const ORGAN_VS = /* glsl */ `
#ifdef VERTEX_INK
attribute vec3 ink;
varying vec3 vInk;
#endif
// organ depth (organ-depth.ts): how tucked in this vertex is, 0..1, baked at load (a geometry without it reads 0)
attribute float depthAo;
varying float vAo;
// the rim strip (rim-profile.ts): this vertex's distance from the silhouette over RIM_ZONE (0..1) and its region's offset from the organ's tilt profile (0.5 none); a geometry without them reads 0 and the strip is off (rimW 0)
attribute float rimD;
attribute float rimC;
varying float vRimS;
varying float vRimC;
// the normal the shade steps, the lit patch and the soft light are cut by: the mesh's own normal jags over a mesh that is a vertex every 2.5 units (and its slivers), and every contour cut by it wobbles
// (the dark crescent on the spleen, the lit patch on the liver, Mohammad 20 Nov: "jagged edges"). shadeN is the rest normal smoothed over the surface (normal-smooth.ts), shadeK how much of it (1 at rest;
// the scarred liver takes back some of its own bumpy normal, the gut keeps all of its own: its folds are the relief)
attribute vec3 shadeN;
uniform float shadeK;
// the liver look's place in its texture (liver-texture.ts): the vertex's rest place in the figure; the other organs leave it 0
attribute vec2 restUV;
varying vec2 vRest;
uniform vec4 box;
varying vec3 vN;
varying vec3 vNw;   // the normal in WORLD axes (the model matrix: the light is fixed in the world, not on the screen)
varying vec3 vV;
varying vec2 vBox;
varying vec4 vClip;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 sn = normalize(mix(normal, shadeN, shadeK));
  vN = normalize(normalMatrix * sn);
  vNw = normalize(mat3(modelMatrix) * sn);
  vV = normalize(-mv.xyz);
  vAo = depthAo;
  vRimS = rimD;
  vRimC = rimC - 0.5;
  vRest = restUV;
  // where this point sits in the organ's own flat box: (0,0) top left, (1,1) bottom right, as the SVG gradient's objectBoundingBox
  vBox = vec2((position.x - box.x) / max(box.z, 1e-5), (box.y - position.y) / max(box.w, 1e-5));
#ifdef VERTEX_INK
  vInk = ink;
#endif
  gl_Position = projectionMatrix * mv;
  vClip = gl_Position;
}`;

export const ORGAN_FS = /* glsl */ `
${FADE_GLSL}
uniform vec3 o1;
uniform vec3 o2;
uniform vec3 o3;
uniform vec3 color;
uniform vec4 ogLight;
uniform vec4 ogDark;
uniform vec4 volLight;   // see-through fill: #ogVol's light stop (--light-ink and its opacity)
uniform vec4 volShade;   // its shade stop: --og-vol-shade and its opacity
uniform vec4 volGeo;     // its centre (cx, cy), radius, and the offset where the light has ended
uniform float volShadeAt;
uniform vec3 shadeSteps; // the inner shade's three strokes' opacities (the right atrium's are fainter)
uniform float rimK;      // the rim light's opacity (0 on the liver and the stomach: too shiny, owner 20 Nov)
uniform vec3 page;
uniform float layer;
${SEE_DECL}
${FOCUS_REVEAL_DECL}
uniform float inkAmount;
// the embolized spleen (infarct.ts): x how far the infarct has come in (0 none: nothing below runs), y the dither's coverage (1 whole),
// z the dither's cell in device pixels, w the box's width over its height
uniform vec4 infA;
uniform vec3 infPale;   // the look's pale tone the dead tissue takes
uniform vec3 infLine;   // the line along its edge
// the liver look (liver-texture.ts): one channel, the light; the septum (0) and the nodule's tone (128 of 255) are the same at every texel,
// so they are constants below (10 Dec audit 2.3); nodAmt 0 when the organ has none
uniform sampler2D nodTex;
uniform float nodAmt;
uniform vec3 sepDelta;
uniform vec2 nodK;
varying vec2 vRest;
// the pool of blood in the stomach (pool-level.ts), drawn per pixel: x the surface's place in the box (vBox.y), y the figure's units in one box height, z how much blood there is (0 none: nothing below runs),
// w how strongly the jet lands on the surface; poolLand x the landing's place in the box (vBox.x), y its half width in box widths (16 figure units), z how high the ripples stand (0 none: they ease out with the bleed), w their phase (radians, from the clock); poolDelta how far the pool's colour is from the organ's
uniform vec4 poolA;
uniform vec4 poolLand;
uniform vec3 poolDelta;
// where the pool fades out toward the duodenum: x the box's x (vBox.x) where it starts to fall, y where it is gone (pool-level.ts POOL_FADE_START / POOL_FADE_END, as the box's shares)
uniform vec2 poolFade;
// the stream's run through the stomach: each ring's centre in the figure target's pixels (x, y) and its radius in pixels (z); poolWin.x one figure
// unit in pixels, poolWin.y how much of the stream shows (0 none); the rings' z is their radius in pixels
uniform vec4 poolRun[${RUN_POINTS}];
uniform vec2 poolWin;
// the blood itself, as the bleeding jet wears it (disease/paint.ts recolour): its lit colour and its shade, lit in three cel bands by the world light and laid over the wash below the surface
uniform vec3 poolBlood;
uniform vec3 poolShadeC;
// Settings > Figure depth: organDepth (0 off, 1 on, eased) adds the baked crease and contact shade and a soft light from the upper left
uniform float depthAmt;
// the dive's cutaway window (atlas-look-plan 3.1): x, y the dive point on the screen (ndc), z the radius that is cleared (ndc half-heights; below 0 nothing is), w the aspect; the same for every organ
uniform vec4 cut;
varying vec4 vClip;
#ifdef VERTEX_INK
varying vec3 vInk;
#endif
varying vec3 vN;
varying vec3 vNw;
varying vec3 vV;
varying vec2 vBox;
varying float vAo;
varying float vRimS;
varying float vRimC;
uniform vec4 rimP0;   // the organ's tilt profile (rim-profile.ts): the normal's z at eight points from the silhouette (0) to RIM_ZONE in (1)
uniform vec4 rimP1;
uniform float rimW;   // how much of the strip's own tilt the organ takes: 1, less as the scarred liver takes back its own bumpy normal, 0 with no strip
// the shade normal: the interpolated one, but in the rim strip its TILT is the profile's at the pixel's interpolated distance from the rim, so the crescent's edge follows the rim whatever the triangulation (rim-profile.ts rimShadeNormal, the JS twin)
vec3 rimShadeNormal(vec3 n) {
  float f = clamp(vRimS, 0.0, 1.0) * 7.0;
  vec4 wa = max(vec4(0.0), 1.0 - abs(f - vec4(0.0, 1.0, 2.0, 3.0))), wb = max(vec4(0.0), 1.0 - abs(f - vec4(4.0, 5.0, 6.0, 7.0)));
  float nzP = clamp(dot(rimP0, wa) + dot(rimP1, wb) + vRimC, 0.0, 1.0);
  float hl = length(n.xy);
  // (the speck guard: where the normal nearly faces the eye its direction round the rim, n.xy / |n.xy|, is noise, so the strip's share fades in with |n.xy|, RIM_SPECK in rim-profile.ts; twin: rimShadeNormal there)
  float k = (1.0 - smoothstep(0.75, 1.0, vRimS)) * rimW * smoothstep(${num(RIM_SPECK[0])}, ${num(RIM_SPECK[1])}, hl);
  vec2 dir = hl > 1e-4 ? n.xy / hl : vec2(0.0);
  return normalize(mix(n, vec3(dir * sqrt(max(0.0, 1.0 - nzP * nzP)), nzP), k));
}
// the pool's share along the box's x: 1 up to the fade's start, a smootherstep down to 0 at its end (pool-level.ts poolFadeShare)
float poolFadeAt(float bx) {
  float t = clamp((poolFade.x - bx) / max(poolFade.x - poolFade.y, 1e-4), 0.0, 1.0);
  return 1.0 - t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}
${INFARCT_GLSL}
const vec3 LIGHT = vec3(${ORGAN_LIGHT.map((v) => num(v)).join(', ')});   // (normalized here, not by a constant expression in GLSL: one less thing a phone's compiler can refuse)
void main() {
  // (the derivatives first, before the window's discard: a quad whose other pixels were dropped gives a garbage fwidth on a device that drops the lane, tests/no-derivative-after-discard.test.ts)
  vec3 nws = rimShadeNormal(normalize(vNw));
  float turn = 1.0 - clamp(nws.z, 0.0, 1.0);
  float w = max(fwidth(turn), 1e-4);
  float fwLam = fwidth(dot(nws, LIGHT));
  float fwPool = fwidth(vBox.y) * poolA.y;
  // (the infarct's distance and its derivative, before the window's discard: a derivative taken after a discard is garbage on a device that drops the lane)
  float infSd = infA.x > 0.004 ? infDist(vBox, infA.w) : 1.0;
  float infAa = max(fwidth(infSd), 1e-5);
  vec4 nt = texture2D(nodTex, vRest);   // (the nodules' texture is mipmapped: its implicit LOD is a derivative too, so it is read here, before the discard, never after it)
  // the window: the wash clears round the dive point, soft at its edge, so the lobule shows inside
  vec2 q = vClip.xy / vClip.w - cut.xy;
  float win = smoothstep(cut.z, cut.z + 0.3, length(vec2(q.x * cut.w, q.y)));
  if (win < 0.004) discard;
  vec3 n = normalize(vN);
  // the gradient from the box's (.15,0) to (.85,1)
  vec2 g = vec2(0.7, 1.0);
  float t = clamp(dot(vBox - vec2(0.15, 0.0), g) / dot(g, g), 0.0, 1.0);
  vec3 fill = mix(o1, o2, t);
#ifdef VERTEX_INK
  // what varies over the surface (nodules, the dead spleen, the pool) moves the fill by as much as it moves the organ's one colour
  fill += (vInk - color) * inkAmount;
#endif
  float lay = layer;
  // (the funnel of the duodenum, the antrum and the bend share the stomach's pool, and it fades out along the figure's x: poolFadeAt; the duodenum reads the stomach's box x, gutLook)
  float poolZ = poolA.z * poolFadeAt(vBox.x);
  float poolBody = 0.0, poolSkin = 0.0, poolRip = 0.0, poolDeep = 1.0, poolSlope = 0.0;
  if (poolZ > 0.004) {
    // the pool: a level in the figure (a line across the stomach, per pixel, never per vertex), mirrored by poolShade in pool-level.ts (which the node render and the tests run).
    // dU is how many figure units below the surface this pixel is (negative above it).
    // ripples: gentle waves run out along the surface from where the jet lands (the surface is seen edge-on, so a ring is a wave of the waterline): the level rises and falls by a unit or two,
    // dying away with distance, and the crests catch the light.
    float dxU = (vBox.x - poolLand.x) * 16.0 / max(poolLand.y, 1e-4);
    float ad = abs(dxU);
    float env = (1.0 - exp(-ad / 4.0)) * exp(-ad / 70.0);
    float th = 6.2831853 * ad / 24.0 - poolLand.w;
    float amp = poolLand.z * (0.5 + 0.5 * poolA.w) * ${num(RIPPLE_AMP)};
    float rise = amp * env * sin(th);
    float slope = amp * env * cos(th) * (6.2831853 / 24.0) * sign(dxU);
    // the mound: where the stream lands the surface stands up in a soft crest (pool-level.ts moundHeight), eased with the ripples
    float mound = ${num(MOUND)} * (0.5 + 0.5 * poolA.w) * clamp(poolLand.z, 0.0, 1.0) * exp(-pow(dxU / ${num(MOUND_HALF)}, 2.0));
    float dU = (vBox.y - poolA.x) * poolA.y - rise + mound;
    float aa = max(fwPool, 1.5);   // the waterline is a soft blend a few units wide (colours blend, never step), and never narrower than a pixel
    float body = smoothstep(-aa, aa, dU);
    float wet = smoothstep(-3.5, -aa, dU) * (1.0 - body);   // the meniscus: the wall just above the surface is wet, a faint film that climbs a few units and fades
    fill += poolDelta * (0.25 * wet * clamp(poolZ, 0.0, 1.0));   // (the film goes with the pool's strength: it never stops as a line past the fade)
    // below the surface the blood is drawn at the end (the cel bands below): its depth, the jet's lit skin on the surface and the ripples' crests are kept here
    poolBody = body * poolZ;
    poolDeep = 1.0 - ${num(DEPTH_DARK)} * smoothstep(0.0, 90.0, dU) * poolBody;   // deeper blood is a little darker, in the same hue
    float lobe = exp(-pow((vBox.x - poolLand.x) / max(poolLand.y, 1e-4), 2.0));   // the jet lands: a lighter, fresher patch on the surface, a little wider than the jet
    float skin = (1.0 - smoothstep(0.0, 6.0, dU)) * smoothstep(-0.5, 2.0, dU);   // the lit skin of the surface: a few units under it
    // a pale foam skin on the mound's crest
    float foam = exp(-pow(dxU / ${num(FOAM_HALF)}, 2.0)) * (1.0 - smoothstep(3.0, 9.0, dU)) * smoothstep(-1.0, 1.5, dU) * ${num(FOAM_K)} * clamp(poolLand.z, 0.0, 1.0);
    poolSkin = clamp((0.07 + poolA.w * lobe * 0.12) * skin * poolZ + foam * poolZ, 0.0, 1.0);
    float band = (1.0 - smoothstep(0.0, 9.0, dU)) * smoothstep(-1.5, 1.0, dU);   // the ripples' light lies in the blood's top few units
    poolRip = clamp(abs(slope) * 0.5, 0.0, 0.2) * band * poolZ;
    poolSlope = slope;
    lay = mix(layer, 1.0, poolBody);   // blood is not a wash: it lies on the page opaque, so it is the jet's red, not mauve
  }
  if (nodAmt > 0.0) {
    // (the septum is 0 at every texel: sepDelta adds nothing and the light keeps its whole share;
    //  the tone is the byte 128 at every texel, read as 128 / 255)
    fill *= 1.0 + (128.0 / 255.0 - 0.5) * nodK.y * nodAmt;
    float nl = (nt.r - 0.5) * 2.0;
    fill = mix(fill, nl > 0.0 ? ogLight.rgb : ogDark.rgb, abs(nl) * nodK.x * nodAmt);
  }
  // #ogVol (the original stage.js): --light-ink at its first stop's opacity from the centre out to the light's end, then --og-vol-shade from its start to the rim
  float r = distance(vBox, volGeo.xy) / volGeo.z;
  fill = mix(fill, volLight.rgb, volLight.a * (1.0 - clamp(r / volGeo.w, 0.0, 1.0)));
  fill = mix(fill, volShade.rgb, volShade.a * clamp((r - volShadeAt) / (1.0 - volShadeAt), 0.0, 1.0));
  // the embolized spleen's dead wedges (infarct.ts): the look's pale tone, one crisp cel step at the edge (a half-tone band along it, the full tone inside), never the stage's colour
  float infLn = 0.0;
  if (infA.x > 0.004) {
    float inside = 1.0 - smoothstep(-infAa, infAa, infSd);
    float core = 1.0 - smoothstep(-${num(RIM_W)} - infAa, -${num(RIM_W)} + infAa, infSd);
    fill = mix(fill, infPale, inside * infA.x * mix(${num(RIM_K)}, ${num(CORE_K)}, core));
    infLn = (1.0 - smoothstep(0.5 * ${num(EDGE_PX)} * infAa, 0.5 * ${num(EDGE_PX)} * infAa + infAa, abs(infSd))) * infA.x;
  }
  // the inner shade: three soft steps of the turn away from the eye (the original strokes 30/18/8 px)
  // (the turn is measured against the figure's own facing axis (+z in the world), not the camera's: tilting or orbiting must never change an organ's shading, Mohammad 20 Nov 2026
  //  "when i tilt, the organs and everything loses shading or becomes darker"; at the rest view the eye is on that axis, so the look there is exactly the original's)
  vec3 nw = nws;
  float ndv = clamp(nw.z, 0.0, 1.0);
  // the steps stack as the original's strokes do (each over the last), at og-dark's own alpha, and sit on the lower right edge: the original moves its shade
  // strokes by (-3.5, -5) inside the organ's clip, so the upper left edge gets almost none
  vec2 side = length(nw.xy) > 1e-4 ? normalize(nw.xy) : vec2(0.0);
  float lowerRight = smoothstep(-0.35, 0.65, dot(side, vec2(0.57, -0.82)));
  // (ONE monotonic ramp that reaches the three strokes' total at the rim and passes each plateau (30/18/8 px, blended per the owner's rule): three one-pixel smoothsteps were three crisp concentric
  //  bands at a close-up rim, review 21 Nov #16. The total is the same product of the strokes' alphas; the ramp's own value at turn .56 / .77 / .93 is within a hair of the plateaus .09 / .24 / .41 of the stack)
  float k = (1.0 - (1.0 - shadeSteps.x) * (1.0 - shadeSteps.y) * (1.0 - shadeSteps.z)) * smoothstep(0.35, 1.0, turn);
  fill = mix(fill, ogDark.rgb, ogDark.a * k * lowerRight);
  // the rim light on the edge that faces the top left
  float lit = smoothstep(0.62, 0.8, turn) * clamp(dot(side, vec2(-0.6, 0.8)), 0.0, 1.0);
  fill = mix(fill, ogLight.rgb, ogLight.a * rimK * lit);
  // Organ depth (a step beyond the original; with depthAmt 0 nothing below runs and the fill is exactly the wash above). Three soft steps, in the look's own tones:
  // the baked tuck (creases, where one organ meets another) in og-dark, the side turned from a light at the upper left of the screen in og-dark, the side facing it in og-light
  // (the tuck keeps the light out). One baked byte per vertex and one dot: no texture, no pass.
  if (depthAmt > 0.001) {
    float ao = clamp(vAo, 0.0, 1.0);
    float wa = 0.12;
    float tuck = (smoothstep(0.2 - wa, 0.2 + wa, ao) + smoothstep(0.5 - wa, 0.5 + wa, ao) + smoothstep(0.8 - wa, 0.8 + wa, ao)) * (1.0 / 3.0);
    float lam = dot(nws, LIGHT);   // n.L in the world: the camera never changes it
    float wl = 0.08 + fwLam;
    float away = 1.0 - smoothstep(0.3 - wl, 0.3 + wl, lam);
    float toward = smoothstep(0.7 - wl, 0.7 + wl, lam) * (1.0 - ao);
    fill = mix(fill, ogDark.rgb, clamp(ogDark.a * (1.5 * tuck + 0.6 * away), 0.0, 1.0) * depthAmt);
    fill = mix(fill, ogLight.rgb, clamp(ogLight.a * 0.5 * toward, 0.0, 1.0) * depthAmt);
  }
  fill = mix(fill, infLine, infLn * ${num(LINE_A)});   // (the edge's line is laid last: the shade and the light never wash it out)
  // the organ lies on whatever is behind it at the layer's opacity, as the original's organ groups do (blended in the original's order: layer.ts); the dive fades the layer, no dots.
  // the organ veil (organ-veil/config.ts): an organ in front of the kidney, the spleen or the caudate lobe lets it show, its fill taken down where the one behind is, as the zoom closes (its line stays)
  // the blood, as the jet is drawn (CelObject, bleed.ts): matte, three cel bands of the world light between its shade and its colour, the band edge one device pixel wide.
  // It replaces the organ's wash below the surface, so the pool and the stream are one material, not a tinted wall.
  if (poolBody > 0.001) {
    float qd = (dot(nws, LIGHT) * 0.5 + 0.5) * ${num(POOL_BANDS)};
    float wq = fwLam * 0.5 * ${num(POOL_BANDS)} * 0.5;
    float bb = (floor(qd) + smoothstep(0.5 - wq, 0.5 + wq, fract(qd))) / ${num(POOL_BANDS)};
    vec3 cel = mix(poolShadeC, poolBlood, clamp(bb, 0.0, 1.0)) * poolDeep;
    cel = mix(cel, ogLight.rgb, poolSkin);
    cel = mix(cel, poolSlope > 0.0 ? ogLight.rgb : ogDark.rgb, poolRip);
    fill = mix(fill, cel, poolBody);
  }
  // the stream runs inside the stomach, behind its front wall: the wall's wash is opened along its own silhouette on the screen, so it is seen through the wall (pool-level.ts WINDOW_K).
  // The rings are in the figure target's pixels (OrganLayer.writeStreamWindow); frvC carries this target's pixels to them, as the focus reveal's does.
  if (poolWin.y > 0.001) {
    vec2 pp = gl_FragCoord.xy * frvC.xy * frvC.zw;
    float dmin = 1e5;
    for (int i = 0; i < ${RUN_POINTS - 1}; i++) {
      vec2 a = poolRun[i].xy, ab = poolRun[i + 1].xy - a;
      float t = clamp(dot(pp - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
      dmin = min(dmin, length(pp - a - ab * t) - mix(poolRun[i].z, poolRun[i + 1].z, t));
    }
    lay *= 1.0 - ${num(WINDOW_K)} * poolWin.y * (1.0 - smoothstep(${num(WINDOW_PAD)} * poolWin.x, ${num(WINDOW_PAD + WINDOW_SOFT)} * poolWin.x, dmin));
  }
  lay *= 1.0 - seeAmount(gl_FragCoord.xy);
  // the focus reveal (focus-reveal/config.ts): an organ that hides what the camera is looking at (the liver's tip over the GE junction) lets it show, its fill taken down round it (its line stays)
  lay *= 1.0 - frvOcc * frvP.w * frvAt(gl_FragCoord.xy);
  // a removed spleen thins out in a Bayer order (infarct.ts GONE_COVER): a pattern, never a flat fade; the share kept eases, so pixels leave one by one
  if (infA.y < 1.0 && (bayer4(gl_FragCoord.xy / infA.z) + 0.5) / 16.0 >= infA.y) discard;
  gl_FragColor = vec4(fill, lay * fade * win);
}`;

/** The organ outline: the hull's width in the figure's units (the original's .org-line is 1.1 SVG units, the kidney 1.4), so it scales with the figure as the original's does,
 *  never under one device pixel. Feeds INK_FS (its varyings vHi and vU). */
export const ORGAN_INK_VS = /* glsl */ `
${INK_RIM_GLSL}
uniform float px;
uniform float dpr;
#ifdef INK_EDGE
attribute float ringD;   // steps in from the rim ring (contour.ts ringDistance)
varying float vRd;
#endif
attribute vec3 hullN;   // the smoothed normal the outline is pushed out along (normal-smooth.ts): the mesh's own normals jag at a coarse rim
uniform vec2 res;
uniform float hiOn;   // 0..1: a slide's pin or a tapped organ (highlight.ts OrganPins): the line widens by hiPx figure units and takes the organ's highlight colour
uniform float hiPx;
varying float vHi;
varying float vU;
void main() {
  vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vU = uv.x;
  vHi = hiOn;
  float wpc = c.w * 2.0 / (res.y * projectionMatrix[1][1]) * 300.0;   // the figure's units under one CSS px here
  float w = max(1.0 / max(dpr, 1.0), (px + hiOn * hiPx) / max(wpc, 1e-6));
#ifdef INK_EDGE
  vRd = ringD;
  w += 1.0 / max(dpr, 1.0);   // (one device pixel past the line: the coverage ramp takes it back, INK_FS)
#endif
  vec2 nd = (projectionMatrix * vec4(normalMatrix * hullN, 0.0)).xy;
  float l = length(nd);
  nd = l > 1e-5 ? nd / l : vec2(0.0);
  c.xy += nd * w * inkRim(hullN) * 2.0 / res * c.w;
  gl_Position = c;
}`;

/**
 * The one rule for where the stomach's cut (placed.ts stomachCut) drops a fragment: the cut's attribute, INTERPOLATED across the triangle, below one half. The fill, its outline and the gut's
 * depth pass all discard by this exact line, and none may step the attribute per vertex first: a triangle across the cut then keeps a different part of itself in each pass, the depth pass wrote
 * a wall the fill had cut away, the funnel behind it lost the depth test, and the page showed through along the pylorus as a dark seam (tests/gut-cut-one-rule.test.ts).
 */
export const CUT_DISCARD = 'if (vCut < 0.5) discard;';

/**
 * The approved placement's gut depth pass (layer.ts GUT_RENDER `pre`): each gut part's depth before any gut fill, no colour, so a pixel keeps only the nearest wall of the one gut surface. A part's
 * own alpha (`esoA`: the rectum's fade) and the stomach's cut (`cutA`, by CUT_DISCARD, the fill's own line) drop it where its fill is gone, and so does the body's dissolve below one half;
 * attributes a part has not got are not read.
 */
export const organPreVs = (esoA: boolean, cutA: boolean): string => /* glsl */ `
${esoA ? 'attribute float esoA;\n' : ''}${cutA ? 'attribute float cutA;\nvarying float vCut;\n' : ''}varying float vA;
void main() {
  vA = ${esoA ? 'esoA' : '1.0'};
${cutA ? '  vCut = cutA;\n' : ''}  // (the SAME expression, in the same order, as the fill's ORGAN_VS: P * (MV * p), never (P * MV) * p. The fill is depth-tested against this pass, and a phone's GPU rounds the two orders apart by a step
  //  of the depth buffer, so half a wall's pixels lost to their own depth and showed the page through: black specks on the stomach and the gut, iPhone 24 Nov. layer.ts also pushes this pass back by PRE_DEPTH_*)
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}`;
/** The depth pass's fragment shader; with the cut (`cutA`) it also discards by CUT_DISCARD. */
/** The body fade below which the gut's depth pass draws nothing (its fragment shader drops every fragment under it; layer.ts skips the draw). */
export const PRE_DEPTH_MIN_FADE = 0.5;
export const organPreFs = (cutA: boolean): string => /* glsl */ `
uniform float fade;
varying float vA;
${cutA ? 'varying float vCut;\n' : ''}void main() {
  if (vA * fade < ${PRE_DEPTH_MIN_FADE.toFixed(1)}) discard;
${cutA ? `  ${CUT_DISCARD}\n` : ''}  gl_FragColor = vec4(0.0);
}`;
/** The flags the depth pass is made with (layer.ts, and the program stand-ins that compile it, materials/prototypes.ts: the same constant on both sides). */
export const ORGAN_PRE_FLAGS = { colorWrite: false, depthWrite: true, transparent: true } as const;
/** Every (esoA, cutA) pair a gut part's depth pass can be made for: the stand-ins compile each under the splash.
 *  The program is keyed on both shaders' text, so a part whose pair no stand-in wore linked its program in the frame that first drew it
 *  ('organ gut depth', 62 ms, a late program after the lift in an iPhone's ?perf at 3c89c597:
 *  a vertex shader of the pair no earlier part had, the fragment shader the same as another's). */
export const ORGAN_PRE_VARIANTS: readonly (readonly [boolean, boolean])[] = [[false, false], [true, false], [false, true], [true, true]];
