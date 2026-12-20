// new-feature: scripts/glsl-comments.mjs (the build drops the // notes of the shaders' template strings; the source keeps them)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'vite';
import { stripGlslComments, stripPiece } from '../scripts/glsl-comments.mjs';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? walk(f) : /\.(?:tsx?|m?js)$/.test(n) ? [f] : []; });
const naive = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '');
type Q = { start: number; end: number };
const quasisOf = (n: unknown, out: Q[][] = []): Q[][] => {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { for (const x of n) quasisOf(x, out); return out; }
  const o = n as Record<string, unknown>;
  if (o.type === 'TemplateLiteral') out.push(o.quasis as Q[]);
  for (const k of Object.keys(o)) if (k !== 'type') quasisOf(o[k], out);
  return out;
};
/** The module with every template's text pieces taken out, and each template's pieces apart. */
const parts = (code: string, lang: 'ts' | 'tsx' | 'js'): { skeleton: string; texts: string[] } => {
  const qs = quasisOf(parseAst(code, { lang }).body), spans = qs.flat().sort((a, b) => b.start - a.start);
  let skeleton = code; for (const q of spans) skeleton = skeleton.slice(0, q.start) + skeleton.slice(q.end);
  return { skeleton, texts: qs.map((q) => q.map((p) => code.slice(p.start, p.end)).join('\u0001')) };
};

test('a note goes, the line stays, and a note that runs on into an interpolation is kept whole', () => {
  assert.equal(stripPiece('  uniform float x; // a note\n  void main() {}', true), '  uniform float x;\n  void main() {}');
  assert.equal(stripPiece('a/**/b', true), 'a b');
  assert.equal(stripPiece('x;\n/* one\ntwo */\ny;', true), 'x;\n\n\ny;');
  assert.equal(stripPiece('float y; // tail ', false), 'float y; // tail ');
  assert.equal(stripPiece(' end\nz; // c', true), ' end\nz;');
});

test('only a GLSL template is touched: a message with a // in it, a template with no semicolon and a backslash line join are left as written', () => {
  const same = (s: string): void => assert.equal(stripGlslComments(s), s);
  same('export const m = `see http://x.org // not a shader ${1}`;');
  same('export const f = `uniform float a // no statement end`;');
  same('export const f = `uniform float a; // joined \\\nnext`;');
  assert.notEqual(stripGlslComments('export const f = `uniform float a; // gone\nvec3 b;`;'), 'export const f = `uniform float a; // gone\nvec3 b;`;');
});

test('every app module comes out the same but for comments: same code outside the templates, same text inside once comments are out, same line count', () => {
  let changed = 0, saved = 0;
  for (const f of walk('src')) {
    if (/[\\/]engine[\\/]hales[\\/]/.test(f)) continue;
    const code = readFileSync(f, 'utf8'), lang = f.endsWith('.tsx') ? 'tsx' : f.endsWith('.ts') ? 'ts' : 'js';
    const out = stripGlslComments(code, lang);
    if (out === code) continue;
    changed++; saved += code.length - out.length;
    const a = parts(code, lang), b = parts(out, lang);
    assert.equal(b.skeleton, a.skeleton, `${f}: the code outside the templates is as it was`);
    assert.deepEqual(b.texts.map(naive), a.texts.map(naive), `${f}: the templates differ by more than comments`);
    assert.equal(out.split('\n').length, code.split('\n').length, `${f}: lines keep their numbers`);
  }
  assert.ok(changed >= 10 && saved > 50000, `the shaders' notes are found (${changed} modules, ${saved} characters)`);
});
