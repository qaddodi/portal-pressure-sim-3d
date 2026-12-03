// Fable review 3 Dec, 8: one card corner. Three corners, named by what they are: --r-control 6 (a button, a field), --r-inner 10 (a block inside a card), --r-card 16 (every card, sheet,
// panel and menu, on every device). Slide cards were clamp(16px, 2.2 vh, 28px) (20 px on a 13-inch MacBook, 25 on a 16-inch) and 18 stacked on a phone, the case card 18 on a phone, and the
// token called --r-card was 10 px and no card wore it. Read from the CSS and the TS mirror, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CARD_R } from '../src/ui/layout/rules2d.ts';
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
