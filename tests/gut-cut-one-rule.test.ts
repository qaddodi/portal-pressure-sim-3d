// The black seam where the stomach meets the pylorus and the duodenum's funnel (owner, 2 Dec 2026: "a seam that shows black/empty at the junction of the stomach with the pylorus/duodenum").
// Root cause: the gut is ONE surface drawn in two steps: a depth pass of every part (`pre`: each pixel keeps the nearest wall) and then the fills, tested against that depth. Where the stomach is cut
// away for the funnel (`cutA`), the fill dropped a fragment where the INTERPOLATED cut was under one half, but the depth pass stepped the attribute per VERTEX first (step(0.5, cutA)) and interpolated
// that, so across every triangle that straddles the cut the two passes kept different parts of the triangle. The depth pass wrote a wall the fill had cut away; the funnel behind it lost the depth
// test; nothing was drawn and the page showed through, a dark line along the pylorus (worst from an angle, where the stomach's wall is nearer than the funnel's).
// The general rule these tests pin: the depth pass and every pass that draws the part drop a fragment by the SAME line (CUT_DISCARD, the cut's attribute interpolated, never stepped per vertex), and on
// the real stomach the two keep exactly the same fragments, from any side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORGAN_MESHES, organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { CUT_DISCARD, ORGAN_FS, ORGAN_INK_VS, ORGAN_VS, organPreFs, organPreVs } from '../src/scene/organs/organ-shader.ts';
import { INK_FS } from '../src/scene/materials/shaders.ts';
import { patchedShaders } from '../src/scene/organs/organ-art.ts';
import { stomachCut } from '../src/scene/organs/placed.ts';
import { THREE_FRAGMENT_NAMES, THREE_VERTEX_NAMES } from '../src/debug/gl-programs.ts';
import { undeclared } from './gl-undeclared.ts';

const bin = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer);

const fill = patchedShaders(ORGAN_VS, ORGAN_FS, ORGAN_INK_VS, INK_FS, { art: false, eso: null, cut: true });
const preVs = organPreVs(false, true), preFs = organPreFs(true);

test('the depth pass, the fill and the outline drop a fragment of the cut by the one line, the cut interpolated', () => {
  const count = (s: string): number => s.split(CUT_DISCARD).length - 1;
  assert.equal(count(fill.fs), 1, 'the fill');
  assert.equal(count(fill.inkFs), 1, 'the outline');
  assert.equal(count(preFs), 1, 'the depth pass');
  for (const [name, vs] of [['fill', fill.vs], ['outline', fill.inkVs], ['depth pass', preVs]] as const) {
    assert.ok(/vCut\s*=\s*cutA\s*;/.test(vs), `${name}: the varying carries the cut's attribute as it is`);
    assert.ok(!/step\s*\(\s*0\.5\s*,\s*cutA/.test(vs) && !/cutA\s*[<>]/.test(vs), `${name}: the cut is not decided per vertex`);
  }
  assert.ok(preFs.includes('varying float vCut;') && preVs.includes('varying float vCut;'), 'the depth pass declares the varying it discards by');
});

test('a part with no cut reads no cut in its depth pass', () => {
  assert.ok(!organPreVs(false, false).includes('cutA') && !organPreFs(false).includes('vCut'));
});

test('every stage declares what it reads (a driver refuses a program that names an undeclared varying)', () => {
  assert.deepEqual(undeclared(preVs, THREE_VERTEX_NAMES), []);
  assert.deepEqual(undeclared(preFs, THREE_FRAGMENT_NAMES), []);
  for (const withEso of [false, true]) {
    const v = organPreVs(withEso, true);
    assert.deepEqual(undeclared(v, THREE_VERTEX_NAMES), [], `esoA ${withEso}`);
  }
});

/** What a pass keeps of a fragment at barycentric (u, v, w) of a triangle whose vertices carry cut values `c`, from the text of its shaders: the cut interpolated (the rule) or stepped per vertex first. */
function keeps(vs: string, c: [number, number, number], b: [number, number, number]): boolean {
  const stepped = /step\s*\(\s*0\.5\s*,\s*cutA/.test(vs);
  const per = stepped ? c.map((x) => (x >= 0.5 ? 1 : 0)) : c;
  return per[0]! * b[0] + per[1]! * b[1] + per[2]! * b[2] >= 0.5;
}

test('on the real stomach the depth pass keeps exactly the fragments the fill keeps, across every triangle of the cut', async () => {
  await organsReady;
  const g = ORGAN_MESHES.stomach!();
  stomachCut(g, new Float32Array(g.getAttribute('position').count * 3));
  const cut = g.getAttribute('cutA').array as Float32Array, idx = g.index!.array;
  let straddling = 0, wrong = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const c: [number, number, number] = [cut[idx[t]!]!, cut[idx[t + 1]!]!, cut[idx[t + 2]!]!];
    if (Math.min(...c) >= 1 || Math.max(...c) <= 0) continue;
    straddling++;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const b: [number, number, number] = [i / 8, j / 8, 1 - i / 8 - j / 8];
      if (keeps(preVs, c, b) !== keeps(fill.vs, c, b)) wrong++;
    }
  }
  assert.ok(straddling > 20, `the cut crosses triangles of the stomach (${straddling})`);
  assert.equal(wrong, 0, `${wrong} fragments kept by one pass and dropped by the other`);
});

test('the twin is honest: stepping the cut per vertex (the old depth pass) differs from the fill on this stomach', async () => {
  await organsReady;
  const old = 'vA = step(0.5, cutA);';
  const g = ORGAN_MESHES.stomach!();
  stomachCut(g, new Float32Array(g.getAttribute('position').count * 3));
  const cut = g.getAttribute('cutA').array as Float32Array, idx = g.index!.array;
  let differ = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const c: [number, number, number] = [cut[idx[t]!]!, cut[idx[t + 1]!]!, cut[idx[t + 2]!]!];
    if (Math.min(...c) >= 1 || Math.max(...c) <= 0) continue;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const b: [number, number, number] = [i / 8, j / 8, 1 - i / 8 - j / 8];
      if (keeps(old, c, b) !== keeps(fill.vs, c, b)) differ++;
    }
  }
  assert.ok(differ > 0, 'with the old rule the passes disagree somewhere on the mesh');
});
