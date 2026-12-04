// The Doppler owns its look (review R4, docs/approved/instruments-own-look.md) and is the template pane of the approved layout (R6, docs/approved/instrument-layout.md):
// ONE stylesheet in its folder names its classes, its selectors are at most two levels deep, it names no host, its three type steps are set once on its root, and its parts
// stand in the layout's order (head, screen, figures, line) in the pane and in the sheet. Node only, source-reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SHEET = 'src/ui/tests/doppler/doppler-card.css';
const PANE = 'src/ui/tests/doppler/DopplerPane.tsx';
const walk = (d: string, out: string[] = []): string[] => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { if (e.name !== 'engine' && e.name !== 'node_modules') walk(p, out); } else if (e.name.endsWith('.css')) out.push(p);
  }
  return out;
};
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
/** The instrument's classes: `.dop` and every `.dop-*` (2D's prefix), and the card back's `.wg-dop-*`, alone or in a compound (`.instrument-view.dop`). */
const PREFIX = /(?<!\d)\.(?:dop(?![\w-])|dop-[a-z][\w-]*|wg-dop-[\w-]+)/;
/** Every selector of a sheet (one per comma alternative), with its at-rule blocks opened. */
function selectors(css: string): string[] {
  const out: string[] = [];
  for (const m of noComments(css).matchAll(/([^{};]+)\{/g)) {
    const pre = m[1]!.trim();
    if (!pre || pre.startsWith('@')) continue;
    let depth = 0, cur = '';
    for (const ch of pre) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; }
    out.push(cur.trim());
  }
  return out.filter(Boolean);
}
/** How many levels (compound selectors) a selector has, leaving out the page's screen-class prefix `:where(:root[data-layout=...])` and what stands inside parentheses. */
function levels(sel: string): number {
  let s = sel.replace(/^:where\([^()]*\)\s*/, '');
  while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, '');
  return s.replace(/\s*[>+~]\s*/g, ' ').trim().split(/\s+/).length;
}

test('the Doppler\'s one sheet is the only stylesheet that names its classes', () => {
  const others = walk('src').filter((f) => f !== SHEET && PREFIX.test(noComments(readFileSync(f, 'utf8'))));
  assert.deepEqual(others, [], 'a Doppler rule outside src/ui/tests/doppler/doppler-card.css');
  assert.ok(!walk('src/ui/tests/doppler').some((f) => f !== SHEET), 'the folder has one stylesheet');
  assert.match(readFileSync(PANE, 'utf8'), /^import '\.\/doppler-card\.css';$/m, 'the pane loads it');
});

test('every selector in the sheet is at most two levels deep and names no host: the face is the root\'s own class', () => {
  const sels = selectors(readFileSync(SHEET, 'utf8'));
  assert.ok(sels.length > 60, `only ${sels.length} selectors read`);
  assert.deepEqual(sels.filter((s) => levels(s) > 2), [], 'deeper than two levels');
  assert.deepEqual(sels.filter((s) => /instrument-workspace|\.t-card|#app|\.dock|\.side\b|\.thumb\b|\.pz\b|\.pz-|\.deck-ui|\.app\b/.test(s)), [], 'a host named in a selector');
  assert.ok(sels.every((s) => PREFIX.test(s) || /^\.ui-seg\.dop-modes/.test(s)), 'every rule is on one of its own parts');
});

test('the three type steps are set once, on the root; the sheet\'s words read them', () => {
  const css = noComments(readFileSync(SHEET, 'utf8'));
  const root = /^\.instrument-view\.dop \{([^}]*)\}/m.exec(css)?.[1] ?? '';
  for (const v of ['--dop-read', '--dop-label', '--dop-cap']) assert.match(root, new RegExp(`${v}: var\\(--fs-\\d+\\)`), `${v} on the root`);
  assert.match(root, /container: dop \/ inline-size/, 'the root is the container its compact head asks');
  for (const [, prop, value] of css.matchAll(/(?:^|[;{\s])(font-size|font):\s*([^;}]+)/g)) {
    // (the vessel list is drawn on the body, outside the root, so it reads the app's caption size: var(--t-cap))
    assert.match(value!, /var\(--dop-(read|label|cap|big)\)|var\(--t-(lab|cap)\)|\d?\.?\d+em\b|inherit/, `${prop}: ${value} is not one of the steps`);
  }
});

test('the parts stand in the approved order, head, screen, figures, line, in the pane and in the sheet', () => {
  const pane = readFileSync(PANE, 'utf8');
  const at = (re: RegExp) => { const m = re.exec(pane); assert.ok(m, String(re)); return m!.index; };
  const order = [at(/className="dop-head"/), at(/className="chart-box dark dop-box"/), at(/className="dop-stats"/), at(/className="dop-note"/)];
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the pane\'s parts in order');
  const css = readFileSync(SHEET, 'utf8');
  const heads = ['── 1 head', '── 2 screen', '── 3 figures', '── 5 line'].map((h) => { const i = css.indexOf(h); assert.ok(i > 0, h); return i; });
  assert.deepEqual([...heads].sort((a, b) => a - b), heads, 'the sheet\'s sections in order');
  // the head is the surface's parts: the Vessel menu and the one Seg
  assert.match(pane, /<VesselMenu className="dop-vessel"/);
  assert.match(pane, /<Seg className="dop-modes"/);
});
