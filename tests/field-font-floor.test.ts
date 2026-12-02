// Every text field is 16 px or more on a touch screen (controls review, M1, 2 Dec). iPhone Safari zooms the whole page when a field under 16 px takes focus, so the rule is one thing,
// not a size per view: a coarse-pointer rule in the base stylesheet covers every <input>, <textarea> and <select>, and no view may re-size a field against it.
// A reader of the stylesheets and the source with no browser (the rule, the field elements in the source, any stronger rule on a field).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseCss, stylesheets, splitSel, type Rule } from './css-parse.ts';

const base = parseCss('app-01-chrome.css', readFileSync(new URL('../src/ui/styles/app-01-chrome.css', import.meta.url), 'utf8'));
const FLOOR = base.find((r) => /pointer:\s*coarse/.test(r.ctx) && r.decls.some((d) => d.prop === 'font-size' && /max\(\s*16px/.test(d.value)));
const NOT_TEXT = ['range', 'checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'hidden', 'color', 'image'];

interface Field { file: string; tag: string; type: string; classes: string[] }
function fields(): Field[] {
  const out: Field[] = [];
  const go = (u: URL): void => {
    for (const d of readdirSync(u, { withFileTypes: true })) {
      if (d.isDirectory()) { if (d.name !== 'engine' && d.name !== 'debug') go(new URL(d.name + '/', u)); continue; }
      if (!d.name.endsWith('.tsx')) continue;
      const text = readFileSync(new URL(d.name, u), 'utf8');
      for (const m of text.matchAll(/<(input|textarea|select|Field)\b([^>]*?)\/?>/g)) {
        const body = m[2]!, cls = /className="([^"]*)"/.exec(body)?.[1] ?? '';
        out.push({ file: d.name, tag: m[1] === 'Field' ? 'input' : m[1]!, type: /\btype="([\w-]+)"/.exec(body)?.[1] ?? (m[1] === 'input' ? 'text' : ''), classes: cls.split(/\s+/).filter(Boolean) });
      }
    }
  };
  go(new URL('../src/', import.meta.url));
  return out;
}
const isText = (f: Field): boolean => f.tag !== 'input' || !NOT_TEXT.includes(f.type);

test('the base stylesheet has the one coarse-pointer rule: every text field, 16 px or more, over the views\' own sizes', () => {
  assert.ok(FLOOR, 'a @media (pointer: coarse) rule with font-size: max(16px, …) in app-01-chrome.css');
  const d = FLOOR!.decls.find((x) => x.prop === 'font-size')!;
  assert.ok(d.important, 'each view sizes its own field: the floor is !important');
  const sels = splitSel(FLOOR!.sel).join(' | ');
  for (const tag of ['input', 'textarea', 'select']) assert.ok(sels.includes(tag), `the floor names ${tag}`);
  for (const t of NOT_TEXT) assert.ok(sels.includes(`[type=${t}]`), `the floor leaves ${t} inputs alone`);
});

test('every field in the source is reached by the floor (a text-like input, a textarea or a select)', () => {
  const all = fields().filter(isText);
  assert.ok(all.length >= 5, `fields found (${all.length})`);
  for (const f of all) assert.ok(f.tag !== 'input' || !NOT_TEXT.includes(f.type), `${f.file}: <${f.tag} type=${f.type}>`);
  const floor = FLOOR!.sel;
  for (const f of fields().filter((x) => x.tag === 'input' && NOT_TEXT.includes(x.type))) assert.ok(floor.includes(`[type=${f.type}]`), `${f.file}: a ${f.type} input is a control, not a text field (it is left out on purpose)`);
});

test('no other rule beats the floor on a field, and no per-view 16 px patch is left', () => {
  const all = [...fields().filter(isText)];
  const classes = new Set(all.flatMap((f) => f.classes));
  const rules: Rule[] = stylesheets().flatMap(([f, css]) => parseCss(f, css));
  const lastOf = (sel: string): string => sel.trim().split(/[\s>+~]+/).pop()!.replace(/::?[\w-]+(\([^()]*\))?/g, '');
  const hits = (sel: string): boolean => { const l = lastOf(sel); return /^(input|textarea|select)\b/.test(l) || [...l.matchAll(/\.([\w-]+)/g)].some((m) => classes.has(m[1]!)); };
  const clash: string[] = [];
  const isFloor = (r: Rule): boolean => r.sel === FLOOR!.sel && r.ctx === FLOOR!.ctx;
  for (const r of rules) {
    if (isFloor(r)) continue;
    if (!r.decls.some((d) => d.important && (d.prop === 'font-size' || d.prop === 'font'))) continue;
    for (const s of splitSel(r.sel)) if (hits(s)) clash.push(`${r.file}: ${s}`);
  }
  assert.deepEqual(clash, [], 'an !important font on a field would beat the 16 px floor');
  // the per-field patches the floor replaced stay gone: a size per view is how a field was missed
  const patches = rules.filter((r) => /pointer:\s*coarse/.test(r.ctx) && !isFloor(r) && splitSel(r.sel).some(hits) && r.decls.some((d) => d.prop === 'font-size' && /^(16px|var\(--fs-16\))$/.test(d.value)));
  assert.deepEqual(patches.map((r) => `${r.file}: ${r.sel}`), [], 'a coarse 16 px rule on one field: the floor does it for all');
});
