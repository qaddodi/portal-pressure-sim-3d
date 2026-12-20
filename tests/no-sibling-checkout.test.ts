// No test needs a sibling checkout (review 2 Dec, F-06 / ARCH-04). 31 test files imported tests/two-d-pin.ts and several more read `PPS_2D_REPO` or a path under /home/claude/: each
// of those tests SKIPPED, or returned early, wherever the checkout was absent (the cloud, Actions, a fresh clone), so it guarded nothing there and said nothing. The old app is retired; the numbers
// the tests hold are this app's own recorded baseline (AGENTS.md "Numbers match the recorded baseline"), moved on by `npm run gen:departures`, never compared with a sibling repository.
// The rule is general: a test reads this repository and nothing beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'rolldown/parseAst';

const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? (n === 'fixtures' || n === 'node_modules' ? [] : walk(p)) : /\.(ts|tsx|mjs|js)$/.test(n) ? [p] : [];
});
const SELF = join('tests', 'no-sibling-checkout.test.ts');
// what a test uses to reach a checkout beside this one: the pin helper, the environment variables that named it, and the fixed paths of the container it used to sit in
const REACHES = [/two-d-pin/, /pinned2D/, /PPS_2D_(?:REPO|CHECKOUT|DIR)\b/, /\/home\/claude\//, /\.\.\/portal-pressure-simulator\//];

/** The lines of a source text that are code or prose a reader would take for a use: comments are kept (a comment that says "when PPS_2D_REPO is set" describes a test that no longer exists). */
export const reaches = (text: string): string[] => text.split('\n').flatMap((l, i) => (REACHES.some((re) => re.test(l)) ? [`${i + 1}: ${l.trim().slice(0, 100)}`] : []));

test('the detector sees each way a test reached for the checkout, and not an ordinary mention of another app', () => {
  assert.equal(reaches("import { pinned2D } from './two-d-pin.ts';").length, 1);
  assert.equal(reaches('const repo = process.env.PPS_2D_REPO;').length, 1);
  assert.equal(reaches("const TWO = '/home/claude/portal-pressure-simulator/src/ui';").length, 1);
  assert.equal(reaches("import(`../portal-pressure-simulator/src/ui/x.js`)").length, 1);
  assert.deepEqual(reaches("assert.equal(card.width, 560, 'the original width');\nassert.ok(!/portal-pressure-simulator|the original simulator/.test(html));"), [], 'prose is not a checkout');
});

test('no test, helper or script of tests/ names the checkout: every comparison with it is gone, and tests/two-d-pin.ts with them', () => {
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
test('no source file is named for the retired app or for being copied from it (.copied., copied/, a 2d suffix)', () => {
  const named = tracked().filter((p) => !p.startsWith('src/engine/') && /\.copied\.|\/copied\/|(^|[/-])(from|looks|cath|organ|rules|tiles|frame|dom|words|figure)?-?2d([./-]|$)/i.test(p));
  assert.deepEqual(named, []);
});
test('no source file opens with a note that it was copied from the retired app', () => {
  const said = tracked().filter((p) => !p.startsWith('src/engine/') && p !== SELF.replace(/\\/g, '/'))
    .filter((p) => /^\s*(\/\/|\/\*+|\*)\s*(Copied (byte for byte |verbatim |whole )?from|First generated from the 2D app)|Kept here since 28 Nov 2026/m.test(readFileSync(p, 'utf8').split('\n').slice(0, 6).join('\n')));
  assert.deepEqual(said, []);
});

// The same ruling for what the code says: no code name and no comment names the retired app; quoted owner words stay as he said them.
const API_2D = new Set(['sampler2D', 'texture2D', 'TEXTURE_2D', 'CanvasRenderingContext2D', 'OffscreenCanvasRenderingContext2D', 'CanvasRenderingContext2DSettings', 'Path2D',
  'texImage2D', 'texSubImage2D', 'texStorage2D', 'copyTexImage2D', 'copyTexSubImage2D', 'compressedTexImage2D', 'framebufferTexture2D', 'TEXTURE_BINDING_2D', 'setTexture2D']);
// "the original" was the retired app's stand-in name (owner, 19 Dec: retire it completely), so a comment may not lean on it either
const OLD_APP = /\b2[dD]\b|\bthe original\b|\boriginal's\b/i;
const saysOld = (c: string): boolean => OLD_APP.test(c.replace(/"[^"\n]*("|$)/gm, ''));
export function sayings2d(path: string, text: string): string[] {
  if (path.endsWith('.css')) return [...text.matchAll(/\/\*[\s\S]*?\*\//g)].filter((m) => saysOld(m[0])).map(() => `${path}: a comment says 2D`);
  const ast = parseAst(text, { lang: path.endsWith('.tsx') ? 'tsx' : path.endsWith('.ts') ? 'ts' : 'js' });
  const out: string[] = [], quiet = text.split('');
  const walk = (n: unknown): void => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x); return; }
    const o = n as { type?: string; name?: string; start?: number; end?: number };
    if ((o.type === 'Identifier' || o.type === 'JSXIdentifier' || o.type === 'PrivateIdentifier') && /2d/i.test(o.name!) && !API_2D.has(o.name!)) out.push(`${path}: ${o.name}`);
    if ((o.type === 'Literal' || o.type === 'TemplateLiteral' || o.type === 'JSXText') && o.start != null) for (let i = o.start; i < o.end!; i++) quiet[i] = ' ';
    for (const k in o) walk((o as Record<string, unknown>)[k]);
  };
  walk(ast);
  for (const m of quiet.join('').matchAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g)) if (saysOld(m[0])) out.push(`${path}: a comment says 2D: ${m[0].trim().slice(0, 90)}`);
  return out;
}
test('no code name and no comment names the retired app (owner, 19 Dec); the canvas and WebGL names are the browser\'s', () => {
  assert.deepEqual(sayings2d('a.ts', 'const STRANDS_2D = 1; // as the 2D app draws it\nconst ok = "2D"; // he said "like 2D"\n'), ['a.ts: STRANDS_2D', 'a.ts: a comment says 2D: // as the 2D app draws it']);
  assert.deepEqual(sayings2d('b.ts', 'const w = 560; // the original width\nconst s = "the original stent";\n'), ['b.ts: a comment says 2D: // the original width']);
  const files = [...tracked(), ...walk2('src', /\.css$/)].filter((p) => !p.startsWith('src/engine/') && p !== SELF.replace(/\\/g, '/'));
  assert.deepEqual(files.flatMap((p) => sayings2d(p, readFileSync(p, 'utf8'))), []);
});
const walk2 = (dir: string, re: RegExp): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk2(p, re) : re.test(n) ? [p.replace(/\\/g, '/')] : [];
});
