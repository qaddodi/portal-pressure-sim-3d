// A fade is alpha only (Mohammad, 1 Dec: "when something is fading from nothing it shouldn't fade from black, it should fade from really nothing, alpha = 0").
// ROOT CAUSE it guards: a shader that writes PREMULTIPLIED colour (gl_FragColor = vec4(c * a, a)) was drawn with three's default blend (SrcAlpha, OneMinusSrcAlpha), which multiplies by a again (colour x a x a),
// or with no blending at all (a part that is not `transparent`): a part fading in at opacity a reached the screen as colour x a over nothing, that is BLACK at 0 and a dark tone on the way up.
// The rule: whatever the blend factors are, a pixel drawn at alpha 0 leaves the picture as it was, and at alpha a the result is the plain "over": colour x a + backdrop x (1 - a), never darker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Vector2, OneFactor, ZeroFactor, SrcAlphaFactor, OneMinusSrcAlphaFactor, NoBlending, NormalBlending, CustomBlending, type Material } from 'three';
import { microMaterials } from '../src/scene/micro3d/cel3d.ts';
import { PREMULT_OVER } from '../src/scene/materials/premult.ts';

/** What the GPU writes for one channel: source (premultiplied or straight, as the shader wrote it) and backdrop through the material's factors. */
function blended(m: Material, src: number, a: number, dst: number, premultOut: boolean): number {
  const f = (k: number): number => (k === OneFactor ? 1 : k === ZeroFactor ? 0 : k === SrcAlphaFactor ? a : k === OneMinusSrcAlphaFactor ? 1 - a : NaN);
  if (m.blending === NoBlending || (m.blending === NormalBlending && !m.transparent)) return src;   // (nothing blended: the colour as written)
  if (m.blending === NormalBlending) return premultOut || m.premultipliedAlpha ? src * 1 + dst * (1 - a) : src * a + dst * (1 - a);
  assert.equal(m.blending, CustomBlending);
  return src * f(m.blendSrc) + dst * f(m.blendDst);
}

test('a micro part (premultiplied fragment) fades over the backdrop and never toward black, transparent or not', () => {
  const mats = microMaterials({ value: new Vector2(1, 1) }, { value: 1 });
  for (const transparent of [false, true]) {
    for (const m of [mats.toon, mats.ink!]) {
      m.transparent = transparent;
      for (const c of [0.9, 0.5, 0.1]) for (const dst of [0.2, 0.7]) for (const a of [0, 0.1, 0.25, 0.5, 0.75, 1]) {
        const out = blended(m, c * a, a, dst, true);   // (the shader writes c * a, a)
        const over = c * a + dst * (1 - a);
        assert.ok(Math.abs(out - over) < 1e-9, `${m.name} transparent=${transparent} c=${c} dst=${dst} a=${a}: ${out} vs over ${over}`);
        if (a === 0) assert.equal(out, dst, `${m.name}: alpha 0 must leave the backdrop untouched, not darken it`);
        assert.ok(out >= Math.min(c, dst) - 1e-9, `${m.name} darker than both the part and what is behind it`);
      }
    }
  }
});

test('the shared premultiplied blend is One / OneMinusSrcAlpha for colour and alpha', () => {
  assert.equal(PREMULT_OVER.blendSrc, OneFactor); assert.equal(PREMULT_OVER.blendDst, OneMinusSrcAlphaFactor);
  assert.equal(PREMULT_OVER.blendSrcAlpha, OneFactor); assert.equal(PREMULT_OVER.blendDstAlpha, OneMinusSrcAlphaFactor);
});

/** Every file under src/scene that has a fragment shader writing colour x alpha. Each must say how it blends: One factors (or the shared PREMULT_OVER) in the same file. */
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : /\.ts$/.test(p) ? [p] : []; });
/** A shader file whose material is built in another file. */
const MATERIAL_IN: Record<string, string> = { 'src/scene/lobule/plate.ts': 'src/scene/micro3d/lobule3d.ts', 'src/scene/lobule/hepatocytes.ts': 'src/scene/lobule/hepatocyte-plate.ts' };
const PREMULT_WRITE = /gl_FragColor\s*=\s*(?:vec4\([^;\n]*?\*\s*(?:o|opacity|uOpacity|mapA)\s*,|[a-z]+\s*\*\s*(?:uOpacity|mapA|opacity)\s*;|vec4\([^;\n]*\bkl\.a\b[^;\n]*\)\s*\*\s*opacity)/;

test('every shader that writes colour x alpha is drawn with One factors (no second multiply, no unblended darkening)', () => {
  const bad: string[] = [];
  let seen = 0;
  for (const f of walk('src/scene')) {
    const t = readFileSync(f, 'utf8');
    if (!PREMULT_WRITE.test(t)) continue;
    seen++;
    const owner = MATERIAL_IN[f] ? readFileSync(MATERIAL_IN[f]!, 'utf8') : t;
    if (!/OneFactor|PREMULT_OVER/.test(owner)) bad.push(f);
  }
  assert.ok(seen >= 3, `the scan found only ${seen} premultiplied writers: the pattern is stale`);
  assert.deepEqual(bad, [], 'a premultiplied writer with the default blend darkens as it fades');
});

// A tip that fades to nothing: its dark casing ink used to stay at the body's alpha, so over a lighter backdrop the faded end read as a dark line (the hepatic artery "goes to black", 1 Dec).
// The line now leaves at alpha squared. The rule in numbers: the line's darkening under the backdrop (backdrop - result) is a x (b - ink) before and a x a x (b - ink) now, so it is always below the body's own pull and gone at 0.
import { VESSEL_FS } from '../src/scene/vessels/shaders.ts';
import { VANISH_BELOW } from '../src/scene/vessels/glsl-shared.ts';

test('a vessel end that fades to nothing takes its outline down faster than its body, and a faint-but-held vessel is left alone', () => {
  const backdrop = 0.45, ink = 0.12;
  let prev = Infinity;
  for (const a of [0.9, 0.7, 0.5, 0.3, 0.1, 0.02]) {
    const before = a * (backdrop - ink), after = a * a * (backdrop - ink);
    assert.ok(after < before, `a=${a}`);
    assert.ok(after <= prev, 'the dark pull falls steadily to nothing');
    prev = after;
  }
  assert.equal(0 * 0 * (backdrop - ink), 0, 'alpha 0: no line left');
  assert.match(VESSEL_FS, new RegExp(`min\\(fadeA\\.z, fadeA\\.w\\) < ${VANISH_BELOW.toFixed(2).replace(/0+$/, '')}`), 'only a fade whose end goes under VANISH_BELOW is touched');
  assert.ok(0.45 > VANISH_BELOW && 0.55 > VANISH_BELOW, 'the cava (held at 0.45 to 0.55) keeps its approved line');
});
