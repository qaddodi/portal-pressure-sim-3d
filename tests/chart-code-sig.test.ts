// new-feature: src/ui/charts/baked
// The key of the baked chart files holds the signature of the code the numbers are made by (scripts/chart-code-sig.mjs; 19 Dec review R7): a curve, ladder or table change that nobody remembered
// to bump used to serve the old numbers. The real bake is run on the smallest deck with a loader hook that records which file imports which, and no file a keyed file reads may be outside the key.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chartCodeFiles, chartCodeSig, stopReason, STOPS } from '../scripts/chart-code-sig.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const rel = (url: string): string => fileURLToPath(url).slice(root.length);

test('the key covers the bake\'s data code and stops at runtime, the UI shell, the scene\'s drawing and the decks\' words', () => {
  const files = new Set(chartCodeFiles());
  for (const f of ['src/ui/charts/baked/make.ts', 'src/ui/charts/baked/key.ts', 'src/ui/charts/curve/data.ts', 'src/ui/charts/ladder/data.ts', 'src/decks/hp/numbers.ts', 'src/clinical/facts.ts', 'src/engine/PINNED.json']) {
    assert.ok(files.has(f), `${f} is in the key`);
  }
  for (const f of ['src/clock/frame.ts', 'src/decks/ag/albumin.copied.ts', 'src/engine/worker.ts', 'src/ui/shell/store.ts', 'src/scene/scene.ts']) {
    assert.ok(!files.has(f), `${f} is not`);
    assert.ok(stopReason(f), `${f} is a named stop`);
  }
  assert.ok([...files].every((f) => !/\.(tsx|css)$/.test(f)), 'no React or CSS file');
  assert.ok(STOPS.every(([, why]) => why.length > 20), 'every stop says why');
  assert.match(chartCodeSig(), /^[0-9a-f]{16}$/);
});

test('the code signature is part of the file key: another code, another key', async () => {
  const { engineKeyOf } = await import('../src/ui/charts/baked/key.ts');
  const pin = { files: { 'hales/portal/metrics.js': 'aa' } };
  assert.notEqual(engineKeyOf(pin, 'aaaa'), engineKeyOf(pin, 'bbbb'));
  assert.equal(engineKeyOf(pin, 'aaaa'), engineKeyOf(pin, 'aaaa'));
});

test('running the real bake on the smallest deck reads no file outside the key from a file inside it', async () => {
  const edges: [string, string][] = [], loaded = new Set<string>();
  registerHooks({
    resolve(spec, ctx, next) {
      const r = next(spec, ctx);
      if (r.url.startsWith('file:') && ctx.parentURL?.startsWith('file:')) edges.push([rel(ctx.parentURL), rel(r.url)]);
      return r;
    },
    load(url, ctx, next) { if (url.startsWith('file:')) loaded.add(rel(url)); return next(url, ctx); },
  });
  process.env.PPS_NO_BAKED = '1';
  const make = await import('../src/ui/charts/baked/make.ts');
  const notes = await import('../src/ui/charts/baked/notes-make.ts');
  const decks = await make.allCopiedDecks();
  const deck = [...decks].sort((a, b) => a.slides.length - b.slides.length)[0]!;
  const eng = make.nodeEngine(), hist = notes.historyEngine();
  try {
    const healthy = (await eng.sequence([{ preset: 'healthy' }]))[0]?.fp ?? null;
    await make.bakeDeck(deck, eng, healthy, { hist, on: () => {} });
  } finally { eng.dispose(); hist.dispose(); }
  const key = new Set(chartCodeFiles());
  const outside = edges.filter(([from, to]) => key.has(from) && to.startsWith('src/') && !key.has(to) && !stopReason(to));
  assert.deepEqual(outside, [], 'a file the bake reads from the key\'s code is neither in the key nor a named stop (scripts/chart-code-sig.mjs STOPS)');
  assert.ok(loaded.size > 100 && [...key].some((f) => loaded.has(f)), 'the bake really ran');
});
