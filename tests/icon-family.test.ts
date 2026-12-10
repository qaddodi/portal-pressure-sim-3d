// One icon family (owner's pick 3 Dec 2026, "Build all as shown"; docs/approved/icons.md): every icon is a stroke drawing from
// src/ui/shell/icon-paths.ts, no bitmap atlas is left, every name the app asks for is drawn, and a glyph stands for one thing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ICON_PATHS, ICON_STROKE } from '../src/ui/shell/icon-paths.ts';
import { DEPTH_ROWS, AUTO_DETAIL_ROW } from '../src/ui/settings/depth-rows.ts';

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
  assert.equal(AUTO_DETAIL_ROW.icon, 'detail-auto', 'Auto detail has its own glyph, not the Show menu\'s layers (pick 4A, 10 Dec)');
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
  const icon = /\.ic\b|\.sh-ic\b|\.chev\b|-ic\b|\.um-(?:hi|check)\b|\.dop-vbtn svg|\.dk-settings svg|:is\(svg, \.ic\)/;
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

// Icon fixes sheet (owner's pick 3 Dec 2026, "Build all as shown"; docs/approved/icons.md "Icon fixes").
test('icon sizes stand on the ladder: 16, 20 or 24 px (12 for ticks in dots), so the 1.8 grid stroke draws 1.2, 1.5 or 1.8 px', () => {
  const icon = /\.ic\b|\.sh-ic\b|-ic\b|\.sr-g\b|\.fr-chev\b|\.rec-mark\b|\.um-(?:hi|check|play)\b|svg\b/;
  const off: string[] = [];
  for (const p of SRC.filter((x) => x.endsWith('.css'))) {
    for (const m of read(p).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1]!.trim().split('\n').at(-1)!;
      if (!icon.test(sel) || !/stroke|\.ic\b|-ic\b|sh-ic|sr-g|fr-chev/.test(sel + m[2])) continue;
      for (const w of m[2]!.matchAll(/(?:^|[;\s])(?:width|height):\s*(\d+(?:\.\d+)?)px/g)) if (!['12', '16', '20', '24'].includes(w[1]!)) off.push(`${p}: ${sel.slice(0, 70)} (${w[1]} px)`);
    }
  }
  assert.deepEqual(off, []);
});

test('the icon fixes: one glyph per meaning, no private drawings, the retired names gone', () => {
  for (const n of ['arrow-left', 'explore', 'scope-ring', 'ffwd']) assert.ok(!(n in ICON_PATHS), `${n} is retired`);
  for (const n of ['record', 'sinusoid', 'enlarge', 'jump', 'shunt', 'breakdown', 'chev-up', 'stent-dia', 'stent-end', 'stent-waist']) assert.ok(n in ICON_PATHS, `${n} is drawn`);
  const src = (p: string) => read(`src/ui/${p}`);
  assert.match(src('settings/SettingsSheet.tsx'), /icon=\{on \? 'stop' : 'record'\}/, 'Record window is the video camera');
  assert.match(src('settings/SettingsSheet.tsx'), /'Show frame breakdown': 'breakdown'/);
  assert.match(src('capture/RecordIndicator.tsx'), /<Icon n="stop" className="rec-mark" \/>/, 'one stop for one recording');
  assert.match(src('case/CaseGuard.tsx'), /icon="chev-left" className="cs-own-back"/, 'Back to the case is a back');
  assert.match(src('case/StopCard.tsx'), /sinusoid: 'sinusoid', anatomic: 'body-fig', endoscopy: 'endoscope'/, 'one glyph per view');
  assert.match(src('action/cards.ts'), /short: 'Sinusoid', icon: 'sinusoid'/);
  assert.match(src('action/cards.ts'), /label: 'Add shunt', short: 'Shunt', icon: 'shunt'/);
  assert.match(src('treat/orders.ts'), /SURGICAL\.map\(\(s\): Proc => \(\{ id: s\.id, icon: 'shunt'/, 'a surgical shunt is not a stent');
  assert.match(src('cards/TilesCard.tsx'), /<I n="enlarge" \/><I n="shrink" \/>/, 'enlarging a card is not full screen');
  assert.match(src('shell/PlayBar.tsx'), /<I n="jump" \/>/);
  const cameras = SRC.filter((p) => /\.(tsx?|js)$/.test(p) && /(?:n|icon)=["{]'?camera|icon: 'camera'|'camera'\s*[,}]/.test(read(p)) && /Icon|MenuItem|icon/.test(read(p))).filter((p) => !p.includes('debug'));
  assert.deepEqual(cameras, ['src/ui/settings/SettingsSheet.tsx'], 'camera is Capture screen only');
  // nothing draws a private glyph: every 24-unit svg path in the app's markup comes from ICON_PATHS
  const priv: string[] = [];
  for (const p of SRC.filter((x) => x.endsWith('.tsx') && !x.includes('debug'))) for (const m of read(p).matchAll(/viewBox="0 0 24 24"[^>]*>\s*(?:\{[^}]*\})?\s*<path d="/g)) priv.push(`${p}: ${m[0].slice(0, 60)}`);
  assert.deepEqual(priv, []);
  assert.ok(!/<(?:path|circle|rect)\b/.test(src('cards/ProcRow.tsx')), 'the step rail draws the family, not its own filled play');
  assert.ok(!/border-(?:top|right): 1\.5px solid var\(--text-3\)/.test(src('styles/from-readings.css')), 'From readings draws the family chevron');
});

test('every glyph\'s ink sits near the centre of the grid (Treat\'s pill was 2.5 units off)', () => {
  // a coarse box from the path's own points: enough to catch a glyph drawn off to one side (jump's big arc is not boxed by its end points;
  // its ink, measured by render for the sheet, centres at 12.2, 12.0)
  for (const n of ['pill', 'record', 'stop', 'sinusoid', 'endoscope', 'fit', 'enlarge', 'shrink', 'shunt', 'breakdown', 'chev-up']) {
    const d = ICON_PATHS[n]!; let x = 0, y = 0; const xs: number[] = [], ys: number[] = [];
    for (const m of d.matchAll(/([MLHVCSAZmlhvcsaz])([^MLHVCSAZmlhvcsaz]*)/g)) {
      const c = m[1]!, v = (m[2]!.match(/-?\d*\.?\d+/g) ?? []).map(Number), rel = c === c.toLowerCase();
      if (/[Mm]|[Ll]/.test(c)) for (let i = 0; i + 1 < v.length; i += 2) { x = (rel ? x : 0) + v[i]!; y = (rel ? y : 0) + v[i + 1]!; xs.push(x); ys.push(y); }
      else if (/[Hh]/.test(c)) for (const a of v) { x = (rel ? x : 0) + a; xs.push(x); }
      else if (/[Vv]/.test(c)) for (const a of v) { y = (rel ? y : 0) + a; ys.push(y); }
      else if (/[Cc]/.test(c)) for (let i = 0; i + 5 < v.length; i += 6) { x = (rel ? x : 0) + v[i + 4]!; y = (rel ? y : 0) + v[i + 5]!; xs.push(x); ys.push(y); }
      else if (/[Ss]/.test(c)) for (let i = 0; i + 3 < v.length; i += 4) { x = (rel ? x : 0) + v[i + 2]!; y = (rel ? y : 0) + v[i + 3]!; xs.push(x); ys.push(y); }
      else if (/[Aa]/.test(c)) for (let i = 0; i + 6 < v.length; i += 7) { x = (rel ? x : 0) + v[i + 5]!; y = (rel ? y : 0) + v[i + 6]!; xs.push(x); ys.push(y); }
    }
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    assert.ok(Math.abs(cx - 12) <= 1.5 && Math.abs(cy - 12) <= 1.5, `${n} centres at ${cx.toFixed(1)}, ${cy.toFixed(1)}`);
  }
});
