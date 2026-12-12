// ?audit on a Mac (frames): the outer page shows the menu and the progress bars and holds the app only in its frames, so its own static imports must stay small: no engine, no 3D scene,
// no deck UI, no stores. (12 Dec: outer.ts read buildInfo from packet/sources.ts, which imports the whole app, so the "menu only" page parsed 604 modules before its first paint; now about 27.)
// Walks the static imports (not `import type`, not `import()`) from the outer page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';

const RE = /^\s*(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"](\.[^'"]+)['"]|^\s*import\s+['"](\.[^'"]+)['"]/gm;
const file = (p: string): string | null => [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`].find((c) => existsSync(c) && statSync(c).isFile()) ?? null;

function graph(entry: string): string[] {
  const seen = new Set<string>(), q = [resolve(entry)];
  while (q.length) {
    const f = q.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(RE)) { const c = file(resolve(dirname(f), (m[1] ?? m[2])!)); if (c) q.push(c); }
  }
  return [...seen].map((f) => relative(process.cwd(), f));
}

test('the audit outer page does not statically import the app (engine, scene, stores, deck UI)', () => {
  const g = graph('src/ui/debug/audit/outer.ts');
  const app = /^src\/(engine|decks|ui\/(shell\/store|deck|bigtime|tests))\b/, scene = /^src\/scene\/(?!labels\/alpha|lenses\/pressure-ramp)/;
  const heavy = g.filter((f) => app.test(f) || scene.test(f) || f === 'src/ui/debug/packet/sources.ts');
  assert.deepEqual(heavy, [], `the outer page pulls the app in through: ${heavy.join(', ')}`);
  assert.ok(g.length < 80, `the outer page's static graph is ${g.length} modules (it was 604 before the build name moved to debug/build-info.ts)`);
});

test('buildInfo lives in its own light file, which the packet code reads too', () => {
  assert.ok(graph('src/ui/debug/build-info.ts').length <= 3);
  assert.ok(graph('src/ui/debug/packet/sources.ts').includes('src/ui/debug/build-info.ts'));
});

test('the Capture controls (decks, engine presets, the figure\'s look) are a chunk of their own, not part of the menu\'s first paint', () => {
  assert.equal(graph('src/ui/debug/audit/outer.ts').includes('src/ui/debug/audit/capture-outer.ts'), false);
});
