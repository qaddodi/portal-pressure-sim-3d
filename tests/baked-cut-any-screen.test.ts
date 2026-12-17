// new-feature: tests/charts-baked.test.ts
// The file the build bakes for a talk is matched with the talk by its words (the store's trust check). The build runs where no screen class is; a screen's own cuts (screen-cuts.ts: a card cut into parts,
// words shared out) must therefore never reach the cut kept as "the one the build baked" (overlay.ts cutFor, bakedCutOf), or that screen drops the file and works every chart live
// (17 Dec: Landmark trials on an iPhone and on the notes' sheet: "the numbers did not come").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const SCRIPT = `
const probe = process.argv[1] === 'phone';
if (probe) globalThis.window = { innerWidth: 402, innerHeight: 874, matchMedia: () => ({ matches: false }) };
const { allCopiedDecks } = await import('./src/ui/charts/baked/make.ts');
const { deckSig } = await import('./src/ui/charts/baked/key.ts');
const { bakedCutOf } = await import('./src/decks/hp/copied-of.ts');
const { screenClass } = await import('./src/decks/screen-cuts.ts');
const out = {};
for (const d of await allCopiedDecks()) out[d.id] = { sig: deckSig(bakedCutOf(d.id) ?? d), shown: deckSig(d) };
console.log(JSON.stringify({ cls: screenClass(), out }));
`;
const run = (as: string) => JSON.parse(execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', SCRIPT, as], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').at(-1)!) as
  { cls: string | null; out: Record<string, { sig: string; shown: string }> };

test('a screen with cuts of its own reads the same baked cut of every talk as the build does', () => {
  const build = run('node'), phone = run('phone');
  assert.equal(build.cls, null, 'the build has no screen class');
  assert.equal(phone.cls, 'phone', 'the probe is an upright phone');
  assert.notEqual(phone.out['landmark-trials']!.shown, build.out['landmark-trials']!.shown, 'the phone does cut Landmark trials its own way (else this proves nothing)');
  const bad = Object.keys(build.out).filter((id) => phone.out[id]!.sig !== build.out[id]!.sig);
  assert.deepEqual(bad, [], 'a talk whose baked cut differs by screen drops its baked file on that screen');
});
