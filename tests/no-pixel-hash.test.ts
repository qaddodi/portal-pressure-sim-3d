// ROOT CAUSE of the stomach view's dots (owner, 2 Dec 2026: "the stomach view has lots of dots artifacts"): a hash's raw output used as a colour in `main`. The retroflexed stomach hashed a fine grid and lit
// the few cells over a threshold (`hsh(cell) > 0.99`: red specks; `> 0.992`: white sparkles), and the esophagus added `hsh(gl_FragCoord.xy)` as grain; either way each value belongs to one pixel or one tiny
// cell with nothing under it, so it shows as a dot. A hash is only ever smoothed into noise (interpolated between lattice points inside a noise function); `main` never reads one. This is the one rule, over
// EVERY program the app draws (tests/gl-all-programs.ts), and the stomach's shader has no hash at all (its noise is smooth plane waves, gastric-scene.ts Waves).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadAllPrograms } from './gl-all-programs.ts';
import { block, driverText } from './shader-text.ts';
import { gastricShaderSource } from '../src/ui/tests/endo/gastric-shader.ts';
import { W_FINE, Waves } from '../src/ui/tests/endo/gastric-scene.ts';

/** The names of the functions that hash (a `fract(sin(...))` in their body), and the ones `main` calls directly. */
export function hashInMain(glsl: string): string[] {
  const text = driverText(glsl), names: string[] = [];
  for (const m of text.matchAll(/\bfloat\s+(\w+)\s*\([^)]*\)\s*\{/g)) {
    const body = block(text, new RegExp(`float\\s+${m[1]}\\s*\\(`));
    if (/fract\s*\(\s*sin\s*\(/.test(body)) names.push(m[1]!);
  }
  if (!/void\s+main\s*\(/.test(text)) return [];
  const main = block(text, /void\s+main\s*\(/);
  return names.filter((n) => new RegExp(`\\b${n}\\s*\\(`).test(main));
}

const { programs } = await loadAllPrograms();

test('the checker finds a hash read in main and passes one smoothed inside a noise function', () => {
  const hsh = 'float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n';
  const noise = 'float gn(vec2 p) { vec2 i = floor(p), u = fract(p); return mix(hsh(i), hsh(i + vec2(1.0, 0.0)), u.x); }\n';
  assert.deepEqual(hashInMain(`${hsh}void main() { float g = hsh(gl_FragCoord.xy); }`), ['hsh']);
  assert.deepEqual(hashInMain(`${hsh}void main() { if (hsh(floor(x * 120.0)) > 0.99) c = RED; }`), ['hsh']);
  assert.deepEqual(hashInMain(`${hsh}${noise}void main() { float g = gn(x * 4.0); }`), []);
});

test('EVERY program the app draws reads a hash only through a noise function, never in main (a raw hash is a dot)', () => {
  const bad = programs.flatMap((p) => hashInMain(p.fragmentGlsl).map((n) => `${p.name}: main reads the hash ${n}()`));
  assert.ok(programs.some((p) => p.name === 'gastric field') && programs.some((p) => p.name === 'endoscopic field'), 'both scope fields are checked');
  assert.deepEqual(bad, []);
});

test('the stomach\'s noise is smooth by construction: no hash anywhere, and its finest relief changes little between neighbouring points', () => {
  assert.deepEqual(hashInMain(gastricShaderSource()), []);
  const w = new Waves('x', 1, 0.09, 12);
  // (a step of a tenth of the finest scale moves the noise by well under its spread: there is no single-sample spike to show as a dot)
  let worst = 0;
  for (let i = 0; i < 2000; i++) {
    const p: [number, number, number] = [Math.sin(i) * 3, Math.cos(i * 1.3) * 3, 3 + Math.sin(i * 0.7)];
    worst = Math.max(worst, Math.abs(w.at([p[0] + 0.009, p[1], p[2]]) - w.at(p)));
  }
  assert.ok(worst < 1.2, `worst step ${worst.toFixed(2)}`);
  assert.equal(W_FINE.k.length, 12);
});
