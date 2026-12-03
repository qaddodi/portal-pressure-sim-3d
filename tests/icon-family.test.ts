// One icon family (owner's pick 3 Dec 2026, "Build all as shown"; docs/approved/icons.md): every icon is a stroke drawing from
// src/ui/shell/icon-paths.ts, no bitmap atlas is left, every name the app asks for is drawn, and a glyph stands for one thing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_PATHS, ICON_STROKE } from '../src/ui/shell/icon-paths.ts';
import { DEPTH_ROWS } from '../src/ui/settings/depth-rows.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const SRC = walk('src').filter((p) => /\.(tsx?|js|css)$/.test(p));
const read = (p: string) => readFileSync(p, 'utf8');

test('the family is stroke paths on the 24 px grid, 1.8 wide', () => {
  assert.equal(ICON_STROKE, 1.8);
  for (const [n, d] of Object.entries(ICON_PATHS)) {
    assert.match(d, /^M[\d\s.,MmLlHhVvCcSsQqTtAaZz-]+$/, `${n} is a plain path`);
    const nums = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    assert.ok(nums.every((v) => v >= -24 && v <= 24), `${n} stays on the grid`);
  }
});

test('no bitmap atlas is left: no icons-*.png file, no mask in any stylesheet, no <i class="ic"> markup', () => {
  for (const f of ['icons-r.png', 'icons-s.png', 'icons-b.png']) assert.ok(!existsSync(`src/ui/brand/icons/${f}`), f);
  for (const p of SRC) {
    const t = read(p);
    assert.ok(!/icons-[rsb]\.png/.test(t), `${p} names the atlas`);
    assert.ok(!/<i className="ic\b|h\('i', \{ class: `ic /.test(t), `${p} writes an atlas <i>`);
  }
});

test('every icon name the app asks for is drawn (a missing one would draw Info or a dot)', () => {
  const asked = new Map<string, string>();
  const pats = [/<(?:Icon|I|OrderIcon) n="([a-z0-9-]+)"/g, /\bicon="([a-z0-9-]+)"/g, /\bicon: '([a-z0-9-]+)'/g, /svgIcon\('([a-z0-9-]+)'/g, /n=\{LOOK_ICON\[l\.tool\] \?\? '([a-z0-9-]+)'\}/g];
  const maps = /(?:const (?:ICON|HELP_ICON|TAB_ICON|TAB_ICONS|LOOK_ICON)\b[^=]*= )(\{[^;]*?\});/g;
  for (const p of SRC.filter((x) => /\.(tsx?|js)$/.test(x) && !x.includes('icon-paths'))) {
    const t = read(p);
    for (const re of pats) for (const m of t.matchAll(re)) asked.set(m[1]!, p);
    for (const m of t.matchAll(maps)) for (const v of m[1]!.matchAll(/(?:icon: )?'([a-z0-9-]+)'(?=\s*[,}])/g)) asked.set(v[1]!, p);
  }
  // (ui-b-*: Button's own class names, keyed by kind, not icons)
  const missing = [...asked].filter(([n]) => !n.startsWith('ui-b-') && !(n in ICON_PATHS)).map(([n, p]) => `${n} (${p})`);
  assert.deepEqual(missing, []);
});

test('one meaning per glyph: the uses that borrowed another glyph have their own', () => {
  const rows = DEPTH_ROWS.map((r) => r.icon);
  assert.equal(new Set(rows).size, rows.length, 'each Figure depth row has its own glyph');
  assert.ok(!rows.includes('layers') && !rows.includes('liver'), 'layers is the Show menu, liver the organ');
  const gauges = SRC.filter((p) => /\.(tsx?|js)$/.test(p) && !p.includes('icon-paths')).filter((p) => /['"]gauge['"]/.test(read(p)));
  assert.deepEqual(gauges, ['src/ui/shell/features.ts'], 'the gauge is Tests and nothing else');
  const settings = read('src/ui/settings/SettingsSheet.tsx'), help = read('src/ui/shell/HelpSheets.tsx'), dock = read('src/ui/tests/copied/dock-words.copied.js');
  assert.match(settings, /'Keyboard shortcuts': 'keyboard'/); assert.match(help, /'Keyboard shortcuts': 'keyboard', Touch: 'touch'/);
  // (the row that draws Touch reads the map's glyph, not Info: the map said touch and the row drew info, 3 Dec review 06 I-02)
  const touchRow = /<MenuItem key="Touch" icon=(?:"([^"]+)"|\{HELP_ICON\.Touch\})/.exec(help);
  assert.ok(touchRow, 'the Touch row is where it was');
  assert.ok(!touchRow[1] || touchRow[1] === 'touch', `the Touch row draws ${touchRow[1]}`);
  assert.match(help, /References: 'refs'/); assert.match(help, /key="Tutorial" icon="learn"/);
  assert.match(dock, /fibroscan: 'fibroscan'/); assert.match(dock, /trials: 'trials'/);
  assert.match(read('src/ui/action/cards.ts'), /short: 'FibroScan', icon: 'fibroscan'/);
});

test('one line weight: no bar, menu or card overrides the icon stroke; every icon rule reads --ic-stroke, which is the family\'s 1.8', () => {
  const tokens = read('src/ui/styles/tokens.css');
  assert.match(tokens, new RegExp(`--ic-stroke: ${ICON_STROKE};`), '--ic-stroke is the family stroke');
  assert.ok(!/--ic-w-[ms]\b/.test(SRC.filter((p) => p.endsWith('.css')).map(read).join('\n')), 'the old per-bar weights are gone');
  const icon = /\.ic\b|\.sh-ic\b|\.chev\b|-ic\b|\.um-(?:hi|check)\b|\.wg-vbtn svg|\.dk-settings svg|:is\(svg, \.ic\)/;
  const off: string[] = [];
  for (const p of SRC.filter((x) => x.endsWith('.css'))) {
    for (const m of read(p).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1]!.trim().split('\n').at(-1)!, w = m[2]!.match(/stroke-width:\s*([^;]+)/);
      if (w && icon.test(sel) && w[1]!.trim() !== 'var(--ic-stroke)') off.push(`${p}: ${sel.slice(0, 80)} (${w[1]})`);
    }
  }
  assert.deepEqual(off, []);
  for (const p of SRC.filter((x) => x.endsWith('.tsx') && !x.includes('TopBar'))) {
    for (const m of read(p).matchAll(/viewBox="0 0 24 24"[^>]*strokeWidth="([\d.]+)"/g)) assert.equal(m[1], String(ICON_STROKE), `${p} draws a 24-unit icon at ${m[1]}`);
  }
});
