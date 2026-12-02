// Controls review C4 (2 Dec 2026): one grab bar. Before it ten bars (sheets, the action card, the case stop, the context menu, the Tests sheet, the presenter's data
// card, its lip and its shuffled strip, the stacked card's grip) were drawn eight ways: 34 to 44 px wide, 3 to 5 px tall, in five inks. The rule held here: a rule that
// draws a small pill bar (a width and a height of a few px, a rounded end) draws it with --grab-w, --grab-h and --grab-ink (tokens.css); where it sits stays its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const css = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? css(p) : p.endsWith('.css') ? [p] : []; });
const px = (body: string, prop: string): number | null => {
  const at = body.search(new RegExp(`(^|[;{\\s])${prop}:\\s*\\d`));
  if (at < 0) return null;
  const v = body.slice(at).split(':')[1]!.trim();
  return v.endsWith('px') || /^\d+px/.test(v) ? Number.parseFloat(v) : null;
};

/** Every rule (selector and body) of a stylesheet, at any depth of @media or @container. */
function rules(text: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [], src = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const walk = (s: string) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open < 0) break;
      let depth = 1, j = open + 1;
      while (j < s.length && depth) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
      const sel = s.slice(i, open).trim(), body = s.slice(open + 1, j - 1);
      if (sel.startsWith('@')) walk(body); else out.push({ sel, body });
      i = j;
    }
  };
  walk(src);
  return out;
}

test('every grab bar is drawn with the grab tokens', () => {
  const bad: string[] = [];
  for (const f of css('src/ui')) {
    for (const r of rules(readFileSync(f, 'utf8'))) {
      if (!/grab|grip|pz-lip::after|pz-shuf::before|pz-data::before/.test(r.sel)) continue;
      const w = px(r.body, 'width'), h = px(r.body, 'height');
      // a bar: one side a few px, the other a few tens (a 20 px hit box or a full-width button is not a bar)
      const bar = w != null && h != null && Math.min(w, h) <= 6 && Math.max(w, h) >= 20 && Math.max(w, h) <= 60;
      if (bar) bad.push(`${f}: ${r.sel} draws ${w} x ${h} px`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the three tokens are typed once, in tokens.css', () => {
  const where = css('src/ui').filter((f) => readFileSync(f, 'utf8').includes('--grab-w:'));
  assert.deepEqual(where.map((f) => f.replaceAll('\\', '/')), ['src/ui/styles/tokens.css']);
});
