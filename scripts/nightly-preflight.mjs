// The nightly's preflight (review 3 Dec, item 3): every tool the night needs is checked FIRST, and a missing one stops the night at once with one line each, instead of 97 skipped tests and a red record
// that blames the code. What the full suite needs and the machine may lack: node 22.18 or newer, the installed dev dependencies (node_modules), the WebAssembly glslang (a dev dependency, so `npm ci` is all it takes)
// and git. Exported so a test can run it with a pretend machine.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

/**
 * The missing tools as plain lines (empty when the night can run). `has` is injectable for tests.
 * @param {{ root: string, nodeVersion?: string, has?: { nodeModules?: boolean, git?: boolean, glslang?: boolean } }} o
 * @returns {Promise<string[]>}
 */
export async function preflight({ root, nodeVersion = process.versions.node, has = {} }) {
  /** @type {string[]} */
  const missing = [];
  const [maj = 0, min = 0] = nodeVersion.split('.').map(Number);
  if (maj < 22 || (maj === 22 && min < 18)) missing.push(`node ${nodeVersion} is too old: package.json needs 22.18 or newer`);
  if ((has.nodeModules ?? existsSync(`${root}node_modules`)) === false) missing.push('node_modules is missing: run `npm ci`');
  const git = has.git ?? spawnSync('git', ['--version']).status === 0;
  if (!git) missing.push('git is not installed');
  let glslang = has.glslang;
  if (glslang === undefined) {
    try {
      const { createGlslang } = await import(createRequire(`${root}package.json`).resolve('glslang-wasm'));
      const g = await createGlslang();
      glslang = (await g.check('#version 300 es\nvoid main() { gl_Position = vec4(0.0); }', { stage: 'vertex' })).diagnostics.length === 0;
    } catch { glslang = false; }
  }
  if (!glslang) missing.push('the WebAssembly glslang does not run (the glslang-wasm dev dependency): run `npm ci`; the 97 shader compile tests cannot run without it');
  return missing;
}
