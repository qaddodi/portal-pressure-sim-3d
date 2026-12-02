// The one switch (UI production audit, 2 Dec 2026; controls review C5): Show, Settings, the right-click menu, Treat's action card, Abdomen's diuretics and albumin and
// Settings › Advanced each drew an on/off switch of their own (five sizes, three thumbs, two eases). Every on/off control now draws Switch (surface/Row.tsx), and only
// surface/row.css slides a thumb or fills a track for "on".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d: string, out: string[] = []): string[] => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); } return out; };
const files = walk('src');
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, ' ');

test('every on/off control draws the one switch: a file with role="switch" renders <Switch', () => {
  const bad = files.filter((f) => /\.tsx$/.test(f) && !f.endsWith('surface/Row.tsx'))
    .filter((f) => { const s = readFileSync(f, 'utf8'); return /role=["']switch["']/.test(s) && !/<Switch\b/.test(s); });
  assert.deepEqual(bad, [], 'draw the mark with Switch (surface/Row.tsx) (or a Row with a switch end), not a track of your own');
});

test('only surface/row.css (the one switch\'s rules) slides a thumb or fills a track for "on"', () => {
  const ON = /(\[aria-checked="true"\]|:checked|\[data-on(="true")?\])/;
  const bad: string[] = [];
  for (const f of files.filter((x) => x.endsWith('.css') && !x.endsWith('surface/row.css'))) {
    for (const m of noComments(readFileSync(f, 'utf8')).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (ON.test(m[1]!) && /transform:\s*translateX\(/.test(m[2]!)) bad.push(`${f}: ${m[1]!.trim().slice(0, 80)}`);
    }
  }
  assert.deepEqual(bad, []);
});

/** The declarations of each rule of a stylesheet, by selector (the last rule wins, as in the cascade). */
function rules(css: string): Map<string, Record<string, string>> {
  const out = new Map<string, Record<string, string>>();
  for (const m of noComments(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decl: Record<string, string> = {};
    for (const d of m[2]!.split(';')) { const i = d.indexOf(':'); if (i > 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).trim(); }
    out.set(m[1]!.trim().replace(/^@media[^{]*/, ''), { ...out.get(m[1]!.trim()), ...decl });
  }
  return out;
}

test('the switch has two sizes on one set of rules, eases on the compositor, and answers forced colours', () => {
  const src = readFileSync('src/ui/surface/row.css', 'utf8'), r = rules(src);
  assert.equal(r.get('.sw')?.['--sw-w'], '38px', 'Show\'s 38 x 22, the approved switch');
  assert.equal(r.get('.sw')?.['--sw-h'], '22px');
  assert.deepEqual([r.get('.sw[data-size="s"]')?.['--sw-w'], r.get('.sw[data-size="s"]')?.['--sw-h']], ['30px', '18px'], 'the card row\'s size, the same drawing');
  assert.equal(r.get('.sw::before')?.opacity, '0', 'the on colour is a faded layer, not a repainted background');
  assert.ok(r.get('.sw::before')?.transition?.startsWith('opacity'));
  assert.equal(r.get('.sw[data-on="true"]::after')?.transform, 'translateX(calc(var(--sw-w) - var(--sw-h)))', 'the thumb travels the track\'s spare width at either size');
  assert.ok(src.includes('@media (forced-colors: active)'));
});
