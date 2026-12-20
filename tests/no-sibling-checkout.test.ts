// No test needs the retired 2D app's checkout (review 2 Dec, F-06 / ARCH-04). 31 test files imported tests/two-d-pin.ts and several more read `PPS_2D_REPO` or a path under /home/claude/: each
// of those tests SKIPPED, or returned early, wherever the checkout was absent (the cloud, Actions, a fresh clone), so it guarded nothing there and said nothing. The 2D app is retired; the numbers
// the tests hold are this app's own recorded baseline (AGENTS.md "Numbers match the recorded baseline"), moved on by `npm run gen:departures`, never compared with a sibling repository.
// The rule is general: a test reads this repository and nothing beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? (n === 'fixtures' || n === 'node_modules' ? [] : walk(p)) : /\.(ts|tsx|mjs|js)$/.test(n) ? [p] : [];
});
const SELF = join('tests', 'no-sibling-checkout.test.ts');
// what a test uses to reach a checkout beside this one: the pin helper, the environment variables that named it, and the fixed paths of the container it used to sit in
const REACHES = [/two-d-pin/, /pinned2D/, /PPS_2D_(?:REPO|CHECKOUT|DIR)\b/, /\/home\/claude\//, /\.\.\/portal-pressure-simulator\//];

/** The lines of a source text that are code or prose a reader would take for a use: comments are kept (a comment that says "when PPS_2D_REPO is set" describes a test that no longer exists). */
export const reaches = (text: string): string[] => text.split('\n').flatMap((l, i) => (REACHES.some((re) => re.test(l)) ? [`${i + 1}: ${l.trim().slice(0, 100)}`] : []));

test('the detector sees each way a test reached for the 2D checkout, and not an ordinary mention of the 2D app', () => {
  assert.equal(reaches("import { pinned2D } from './two-d-pin.ts';").length, 1);
  assert.equal(reaches('const repo = process.env.PPS_2D_REPO;').length, 1);
  assert.equal(reaches("const TWO = '/home/claude/portal-pressure-simulator/src/ui';").length, 1);
  assert.equal(reaches("import(`../portal-pressure-simulator/src/ui/x.js`)").length, 1);
  assert.deepEqual(reaches("assert.equal(card.width, 560, 'the 2D width');\nassert.ok(!/portal-pressure-simulator|2D simulator/.test(html));"), [], 'the 2D width as a number, and the app\'s own page not linking to the 2D app, are not a checkout');
});

test('no test, helper or script of tests/ names the 2D checkout: every comparison with it is gone, and tests/two-d-pin.ts with them', () => {
  const found: string[] = [];
  for (const f of walk('tests')) {
    if (f === SELF) continue;
    for (const l of reaches(readFileSync(f, 'utf8'))) found.push(`${f}:${l}`);
  }
  assert.deepEqual(found, [], 'a test that needs a checkout beside this repo skips wherever it is absent and guards nothing: record the numbers here (npm run gen:departures) and test them');
  assert.throws(() => statSync('tests/two-d-pin.ts'), 'the pin helper is deleted');
});

// Mohammad, 19 Dec: "retire the 2D app and all its references COMPLETELY". No file is named for the retired app or for being copied from it, and none says it was copied from it.
const tracked = (): string[] => [...walk('src'), ...walk('tests'), ...walk('scripts')].map((p) => p.replace(/\\/g, '/'));
test('no source file is named for the retired app or for being copied from it (.copied., copied/, from2d/, looks2d/, *-2d)', () => {
  const named = tracked().filter((p) => !p.startsWith('src/engine/') && /\.copied\.|\/copied\/|(^|[/-])(from|looks|cath|organ|rules|tiles|frame|dom|words|figure)?-?2d([./-]|$)/i.test(p));
  assert.deepEqual(named, []);
});
test('no source file opens with a note that it was copied from the retired app', () => {
  const said = tracked().filter((p) => !p.startsWith('src/engine/') && p !== SELF.replace(/\\/g, '/'))
    .filter((p) => /^\s*(\/\/|\/\*+|\*)\s*(Copied (byte for byte |verbatim |whole )?from|First generated from the 2D app)|Kept here since 28 Nov 2026/m.test(readFileSync(p, 'utf8').split('\n').slice(0, 6).join('\n')));
  assert.deepEqual(said, []);
});
