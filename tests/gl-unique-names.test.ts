import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, ShaderMaterial, BoxGeometry } from 'three';
import { collectMaterials } from '../src/debug/gl-programs.ts';
import { GL_FILES, allPrograms } from '../src/debug/gl-registry.ts';
import { onSceneGraph, programsOfModule } from '../src/debug/gl-auto.ts';
import { glslFiles } from '../scripts/gl-scan.mjs';

const VS = 'void main(){ gl_Position = vec4(position, 1.0); }';
const FS = 'void main(){ gl_FragColor = vec4(1.0); }';

test('two different programs never share a name (the ?gl rows are keyed by it: React warned about two "toon opaque" children)', () => {
  const root = new Group();
  // the same shader text and the same define NAMES, different define VALUES: two programs, one old name
  for (const v of [1, 2, 3]) root.add(new Mesh(new BoxGeometry(), new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, name: 'toon', defines: { LEVELS: v }, transparent: false })));
  const names = collectMaterials(root).map((p) => p.name);
  assert.equal(names.length, 3, 'three distinct programs');
  assert.equal(new Set(names).size, 3, `names are unique: ${names.join(' | ')}`);
  assert.ok(names[0]!.startsWith('toon') && names[1]!.endsWith('#2') && names[2]!.endsWith('#3'), 'the first keeps its name, repeats are numbered in scene order');
});

test('the registered programs on an empty scene have unique names too', () => {
  const names = allPrograms(new Group(), '').map((p) => p.name);
  assert.equal(new Set(names).size, names.length);
});

// (the compile test's own guard takes minutes, so a push never ran it: a sweep for unused exports took three of these marks, 22 Dec)
test('every file that holds GLSL still says how it is compiled: its programs, or that the scene graph holds them', async () => {
  const silent: string[] = [];
  for (const f of (glslFiles() as string[]).filter((x) => !(x in GL_FILES))) {
    const mod = (await import(new URL(`../src/${f}`, import.meta.url).href)) as Record<string, unknown>;
    if (!programsOfModule(f, mod).length && !onSceneGraph(mod)) silent.push(f);
  }
  assert.deepEqual(silent, [], 'no GL_PROGRAMS, no _VS/_FS pair and no GL_ON_SCENE_GRAPH: nothing compiles this file (src/debug/gl-auto.ts)');
});
