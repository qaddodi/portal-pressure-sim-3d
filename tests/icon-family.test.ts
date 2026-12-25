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

test('the family is stroke paths on the 24 px grid, 2.3 wide', () => {
  assert.equal(ICON_STROKE, 2.3);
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
  const settings = read('src/ui/settings/SettingsSheet.tsx'), help = read('src/ui/shell/HelpSheets.tsx'), dock = read('src/ui/tests/kit/dock-words.js');
  assert.match(settings, /'Keyboard shortcuts': 'keyboard'/); assert.match(help, /'Keyboard shortcuts': 'keyboard', Touch: 'touch'/);
  // (the row that draws Touch reads the map's glyph, not Info: the map said touch and the row drew info, 3 Dec review 06 I-02)
  const touchRow = /<MenuItem key="Touch" icon=(?:"([^"]+)"|\{HELP_ICON\.Touch\})/.exec(help);
  assert.ok(touchRow, 'the Touch row is where it was');
  assert.ok(!touchRow[1] || touchRow[1] === 'touch', `the Touch row draws ${touchRow[1]}`);
  assert.match(help, /References: 'refs'/); assert.match(help, /key="Tutorial" icon="learn"/);
  assert.match(dock, /fibroscan: 'fibroscan'/); assert.match(dock, /trials: 'trials'/);
  assert.match(read('src/ui/action/cards.ts'), /short: 'FibroScan', icon: 'fibroscan'/);
});

test('one line weight: no bar, menu or card overrides the icon stroke; every icon rule reads --ic-stroke, which is the family\'s 2.3', () => {
  const tokens = read('src/ui/styles/tokens.css');
  assert.match(tokens, new RegExp(`--ic-stroke: ${ICON_STROKE};`), '--ic-stroke is the family stroke');
  const ctl = read('src/ui/styles/app-02-controls.css');
  assert.ok(ctl.includes('.chev, .tb-menu-ic { --ic-stroke: var(--ic-stroke-mark); }'), 'a disclosure chevron and the menu lines stay light, and nothing else sets its own');
  assert.equal(SRC.filter((p) => p.endsWith('.css')).map(read).join('\n').split(/--ic-stroke:\s/).length - 1, 2, 'the token and the marks rule only');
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
test('icon sizes stand on the ladder: 16, 20 or 24 px (12 for ticks in dots), so the 2.3 grid stroke draws 1.5, 1.9 or 2.3 px', () => {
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

// One glyph, one meaning (review 16 Dec, ICON-01/03/04/08: Check for updates wore Search, Refresh wore Reset, Import wore Export's
// download, both Complete Book rows wore the Guide's book, Exit full screen wore Enter's). The files that may name each glyph; a new
// use of a glyph here, or a glyph named nowhere, fails until it is looked at.
const useFiles = (n: string) => SRC.filter((p) => /\.(tsx?|js)$/.test(p) && !p.includes('icon-paths') && !p.includes('/debug/')
  && new RegExp(`['"\`]${n}['"\`]`).test(read(p))).map((p) => p.replace(/\\/g, '/')).sort();
test('a glyph stands for one thing: the five borrowed uses own their glyphs, and the glyphs they left are not reused', () => {
  for (const n of ['upload', 'refresh', 'cloud-check', 'fullscreen-exit', 'book-stack']) assert.ok(n in ICON_PATHS, `${n} is drawn`);
  const um = read('src/ui/menu/UMenu.tsx'), settings = read('src/ui/settings/SettingsSheet.tsx'), dlg = read('src/ui/deck/DeckDialogs.tsx');
  assert.match(settings, /label: 'Check for updates'[^}]*icon: 'cloud-check'/, 'Check for updates is a cloud with a tick, not Search');
  assert.match(settings, /label: action \?\? 'Refresh'[^}]*icon: 'refresh'/, 'Refresh is the reload arrows, not Reset');
  assert.match(settings, /icon=\{fs\.on \? 'fullscreen-exit' : 'fullscreen'\}/, 'Exit full screen is not Enter full screen');
  assert.match(um, /<I n="upload" \/><span>\{W\.yourScriptsImport\}/, 'Import is an upload');
  assert.match(dlg, /icon="upload" onClick=\{\(\) => file\.current\?\.click\(\)\}>\{W\.importChoose\}/, 'Choose file is an upload');
  assert.match(um, /<Btn icon="book-stack" label="Core 12 talks"/); assert.match(um, /<Btn icon="book-stack" label="All talks"/);
  // download is Export, nowhere Import
  assert.deepEqual([...um.matchAll(/n="download"|icon="download"/g)].length, 1, 'download has one use in the menu: Export script');
  assert.ok(!/icon="download"/.test(dlg), 'Choose file is not a download');
  // the Guide is the only open book; the old Updates stand-ins are not on those rows
  const bookUses = SRC.filter((p) => /\.(tsx?|js)$/.test(p) && !p.includes('icon-paths') && /(?:\bn|\bicon)=["{]'?book['"}]|icon: 'book'/.test(read(p))).map((p) => p.replace(/\\/g, '/'));
  assert.deepEqual(bookUses.filter((p) => p !== 'src/ui/shell/HelpSheets.tsx'), [], 'the open book is the Guide');
  assert.ok(!/label: '(?:Check for updates|Refresh)'[^}]*icon: '(?:search|reset)'/.test(settings));
  // Reset is a setting back to default and Reset everything, nowhere else (Updates' Refresh has its own)
  const resetUses = SRC.filter((p) => /\.(tsx?|js)$/.test(p) && !p.includes('icon-paths') && /(?:\bn|\bicon)=["{]'?reset['"}]|icon: 'reset'/.test(read(p))).map((p) => p.replace(/\\/g, '/'));
  assert.deepEqual(resetUses.filter((p) => !['src/ui/settings/Advanced.tsx', 'src/ui/settings/SettingsSheet.tsx'].includes(p)), []);
  assert.ok(!/label: action \?\? 'Refresh'[^}]*icon: 'reset'/.test(settings));
});

test('every drawn glyph is named somewhere in the app (a drawing nobody asks for is dead weight)', () => {
  const app = SRC.filter((p) => /\.(tsx?|js)$/.test(p) && !p.includes('icon-paths')).map(read).join('\n');
  // glyphs a table or a built string reaches by a computed name
  const COMPUTED = new Set<string>();
  const unused = Object.keys(ICON_PATHS).filter((n) => !COMPUTED.has(n) && !new RegExp(`['"\`]${n}['"\`]|\\b${n.replace(/-/g, '\\-')}\\b\\s*:`).test(app) && !app.includes(`'${n}'`));
  assert.deepEqual(unused, []);
});

// Centring for every glyph, from the drawn ink (curves and arcs sampled, so a bulge counts), not a hand-picked list of 11.
function inkBox(d: string): { cx: number; cy: number } {
  const pts: [number, number][] = []; let x = 0, y = 0, sx = 0, sy = 0, lc: [number, number] | null = null;
  const num = (s: string) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  // arc flags can run into the next number ("0 0 0-14.9" is fine, "00" is not used in this family), so numbers are read as written
  for (const m of d.matchAll(/([MLHVCSAZmlhvcsaz])([^MLHVCSAZmlhvcsaz]*)/g)) {
    const c = m[1]!, rel = c === c.toLowerCase(), v = num(m[2]!), C = c.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0; // (A reads these once per segment group; fixed below)
    if (C === 'Z') { x = sx; y = sy; continue; }
    if (C === 'M' || C === 'L') for (let i = 0; i + 1 < v.length; i += 2) { const px = (rel ? x : 0) + v[i]!, py = (rel ? y : 0) + v[i + 1]!; x = px; y = py; pts.push([x, y]); if (C === 'M' && i === 0) { sx = x; sy = y; } }
    else if (C === 'H') for (const a of v) { x = (rel ? x : 0) + a; pts.push([x, y]); }
    else if (C === 'V') for (const a of v) { y = (rel ? y : 0) + a; pts.push([x, y]); }
    else if (C === 'C' || C === 'S') {
      const n = C === 'C' ? 6 : 4;
      for (let i = 0; i + n - 1 < v.length; i += n) {
        const ax = rel ? x : 0, ay = rel ? y : 0, p0: [number, number] = [x, y];
        const p1: [number, number] = C === 'C' ? [ax + v[i]!, ay + v[i + 1]!] : (lc ? [2 * x - lc[0], 2 * y - lc[1]] : p0);
        const o = C === 'C' ? 2 : 0, p2: [number, number] = [ax + v[i + o]!, ay + v[i + o + 1]!], p3: [number, number] = [ax + v[i + o + 2]!, ay + v[i + o + 3]!];
        for (let k = 1; k <= 16; k++) { const t = k / 16, u = 1 - t; pts.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
        lc = p2; x = p3[0]; y = p3[1];
      }
    } else if (C === 'A') {
      for (let i = 0; i + 6 < v.length; i += 7) {
        const [rx0, ry0, , fa, fs, ex0, ey0] = [v[i]!, v[i + 1]!, v[i + 2]!, v[i + 3]!, v[i + 4]!, v[i + 5]!, v[i + 6]!], ex = (rel ? x : 0) + ex0, ey = (rel ? y : 0) + ey0;
        let rx = Math.abs(rx0), ry = Math.abs(ry0); const dx = (x - ex) / 2, dy = (y - ey) / 2, l = dx * dx / (rx * rx) + dy * dy / (ry * ry);
        if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
        const sq = Math.max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx)) ** 0.5 * (fa === fs ? -1 : 1);
        const cxp = sq * rx * dy / ry, cyp = -sq * ry * dx / rx, cx = cxp + (x + ex) / 2, cy = cyp + (y + ey) / 2;
        const a0 = Math.atan2((y - cy) / ry, (x - cx) / rx); let da = Math.atan2((ey - cy) / ry, (ex - cx) / rx) - a0;
        if (!fs && da > 0) da -= 2 * Math.PI; else if (fs && da < 0) da += 2 * Math.PI;
        for (let k = 1; k <= 24; k++) pts.push([cx + rx * Math.cos(a0 + da * k / 24), cy + ry * Math.sin(a0 + da * k / 24)]);
        x = ex; y = ey;
      }
    }
    if (C !== 'C' && C !== 'S') lc = null;
  }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

test('every glyph\'s ink box is centred on the 24 grid, not 11 of them (outliers listed with the reason, the review\'s measured offsets)', () => {
  // Left off the grid centre on purpose or measured off by the 16 Dec review (ICON-06); a glyph NOT on this list must sit within 1.25 units.
  // `play` and the chevrons are optically centred; the rest are known look fixes waiting for an owner pick, so the list may shrink, never grow.
  const KNOWN: Record<string, string> = {
    play: 'a triangle is centred by its mass, not its box', 'chev-left': 'chevron', 'chev-right': 'chevron', 'chev-up': 'chevron', 'chev-down': 'chevron', check: 'tick',
  };
  const far: string[] = [];
  for (const [n, d] of Object.entries(ICON_PATHS)) {
    if (n in KNOWN) continue;
    const { cx, cy } = inkBox(d);
    if (Math.abs(cx - 12) > 1.25 || Math.abs(cy - 12) > 1.25) far.push(`${n} (${cx.toFixed(2)}, ${cy.toFixed(2)})`);
  }
  assert.deepEqual(far, []);
});

// H-6 (review 19 Dec 2026): a status tick or cross is the family's check and close, drawn, never a font glyph (its weight and centre change by device). The criteria row's data string and the
// capture tool's symbol table name the glyph as data and are the two readers that stay.
test('no ✓ or ✕ is drawn as text in the app: a tick is Icon check, a cross is Icon close', () => {
  const DATA = new Set(['src/ui/charts/criteria/rows.ts', 'src/ui/charts/criteria/CriteriaCard.tsx', 'src/ui/capture/capture-model.ts']);
  const bad = SRC.filter((p) => p.startsWith('src/ui/') && !p.includes('/debug/') && !p.includes('.generated.') && !DATA.has(p)).filter((p) => /[✓✕]/.test(read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')));
  assert.deepEqual(bad, []);
});
