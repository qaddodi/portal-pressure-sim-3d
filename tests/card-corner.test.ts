// Fable review 3 Dec, 8: one card corner. Three corners, named by what they are: --r-control 6 (a button, a field), --r-inner 10 (a block inside a card), --r-card 16 (every card, sheet,
// panel and menu, on every device). Slide cards were clamp(16px, 2.2 vh, 28px) (20 px on a 13-inch MacBook, 25 on a 16-inch) and 18 stacked on a phone, the case card 18 on a phone, and the
// token called --r-card was 10 px and no card wore it. Read from the CSS and the TS mirror, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CARD_R } from '../src/ui/layout/card-rules.ts';
import { M } from '../src/ui/shell/metrics.ts';

const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const walk = (d: string, ext: RegExp): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, ext) : ext.test(f) ? [p] : []; });
const tokens = strip(readFileSync('src/ui/styles/tokens.css', 'utf8'));

test('the three corners are --r-control 6, --r-inner 10 and --r-card 16, and the old --r-sheet is gone', () => {
  assert.ok(/--r-control: 6px; --r-inner: 10px; --r-card: 16px;/.test(tokens));
  assert.equal((tokens.match(/--r-card:/g) ?? []).length, 1);
  const stale = walk('src', /\.(css|tsx?|js)$/).filter((f) => /--r-sheet\b/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(stale, [], '--r-sheet was renamed --r-card (16 px, the same corner); --r-card was renamed --r-inner (10 px)');
});

test('the TS mirrors say the same numbers as the tokens', () => {
  assert.equal(CARD_R, 16);
  assert.deepEqual([M.rControl, M.rInner, M.rCard], [6, 10, 16]);
});

test('every slide card, on every device, wears --r-card: no clamp, no 18 px, no raw corner on a card\'s own box', () => {
  const CARD = /(^|[\s>+~])\.(pz-shade|pz-data|pz-case|pz-panel|pz-card)(?![\w-])(?:\.[\w-]+|:not\([^)]*\)|\[[^\]]*\])*$/;
  const ok = /^(0|var\(--r-card\)|var\(--pz-r\)( var\(--pz-r\) var\(--pz-card-br\) var\(--pz-card-br\))?)$/;
  const seen: string[] = [], bad: string[] = [];
  for (const f of walk('src/ui', /\.css$/)) for (const m of strip(readFileSync(f, 'utf8')).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[1]!.split(',').some((s) => CARD.test(s.trim().replace(/\s+/g, ' ')))) continue;
    for (const d of m[2]!.matchAll(/(?:^|;)\s*(border-radius|--pz-r)\s*:\s*([^;]+)/g)) {
      seen.push(`${f}: ${m[1]!.trim()} { ${d[1]}: ${d[2]!.trim()} }`);
      if (!ok.test(d[2]!.trim())) bad.push(`${f}: ${m[1]!.trim().slice(0, 60)} { ${d[1]}: ${d[2]!.trim()} }`);
    }
  }
  assert.ok(seen.length >= 5, 'the walk found the card rules');
  assert.deepEqual(bad, [], 'a slide card with a corner of its own');
  assert.ok(seen.some((s) => /--pz-r: var\(--r-card\)/.test(s)), 'the floating and the stacked cards set --pz-r from the token');
});

test('the sheets, panels, menus, dialogs and the Tests and Treat cards wear --r-card too, never a raw 16', () => {
  const need: [string, RegExp][] = [
    ['src/ui/shell/shell.css', /\.sh-sheet \{[^}]*border-radius: var\(--r-card\)/], ['src/ui/shell/shell.css', /\.sh-dialog \{[^}]*border-radius: var\(--r-card\)/],
    ['src/ui/treat/treat.css', /\.treat-card\.tr-card\.sf-panel\[data-surface="float"\] \{[^}]*border-radius: var\(--r-card\)/],
    ['src/ui/styles/app-07-floating.css', /\.umenu\.sheet \{[^}]*border-radius: var\(--r-card\) var\(--r-card\) 0 0/],
    ['src/ui/styles/app-03-layouts.css', /\.pal \{[^}]*border-radius: var\(--r-card\)/], ['src/ui/styles/app-02-controls.css', /\.modal \{[^}]*border-radius: var\(--r-card\)/],
    ['src/ui/action/action.css', /\.ac-card > \.ac-plate \{[^}]*border-radius: var\(--r-card\)/],
  ];
  for (const [f, re] of need) assert.ok(re.test(strip(readFileSync(f, 'utf8'))), `${f}`);
});

test('the slide scale hands the plate the same corner (--r), never a clamp', () => {
  assert.ok(/'--r': `\$\{CARD_R\}px`/.test(readFileSync('src/ui/layout/slide-scale.ts', 'utf8')));
  assert.ok(/const r = CARD_R;/.test(readFileSync('src/ui/cards/CardFrame.tsx', 'utf8')));
});

test('a block inside a slide card wears --r-inner: no clamp, never a raw corner between 10 px and a bar\'s round end (3 Dec review 09 H6b)', () => {
  // (the tiles, cells, tables, the objectives box and the quick check's answers were 12 to 22 px clamps, rounder than the 16 px card they sit in; a bar's or a dot's round end, 99 px and over, is not a corner)
  const IN_CARD = /\.pz[-.\s]|\.pz$|\.pzo-|\.pzt|\.pzc|\.dk-/;
  // (the compare chips' wrap .pz-ab is the approved chip row; the lip's lower corners are the card's own edge, --r-card's 16)
  const KEEP = /\.pz-ab$|\.pz-lip::before$/;
  const bad: string[] = [];
  let seen = 0;
  for (const f of walk('src/ui', /\.css$/)) for (const m of strip(readFileSync(f, 'utf8')).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1]!.trim().replace(/\s+/g, ' ');
    if (!IN_CARD.test(sel) || KEEP.test(sel)) continue;
    for (const d of m[2]!.matchAll(/(?:^|;)\s*border-radius\s*:\s*([^;]+)/g)) {
      seen++;
      const v = d[1]!.trim(), px = [...v.matchAll(/(\d+(?:\.\d+)?)px/g)].map((x) => Number(x[1]));
      if (/clamp\(/.test(v) || px.some((n) => n > 10 && n < 99)) bad.push(`${f}: ${sel.slice(-60)} { border-radius: ${v} }`);
    }
  }
  assert.ok(seen > 20, `the walk found only ${seen} corners inside slide cards`);
  assert.deepEqual(bad, []);
});

test('the context menu wears the card corner, in every mode (UI review K-19, owner 4 Dec)', () => {
  const css = readFileSync(join(import.meta.dirname, '../src/ui/shell/context-menu/context-menu.css'), 'utf8');
  const base = css.split('\n').find((l) => l.startsWith('.fcm {')) ?? '';
  assert.ok(base.includes('border-radius: var(--r-card)') || css.split('\n').some((l) => l.includes('background: var(--glass)') && l.includes('border-radius: var(--r-card)')), 'the menu box takes the card corner');
  assert.ok(!css.includes('border-radius: var(--r-inner)'), 'no context-menu corner is the 10 px block corner');
});
