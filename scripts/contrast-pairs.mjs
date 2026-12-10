// Contrast of every text colour the stylesheets paint, in every look, on every ground a card or the page gives it (4 Dec UI review, C-17). The bench in src/ui/debug/contrast.ts
// measures four inks on two grounds; the app paints about thirty. This reads the inks from the sheets themselves (every `color: var(--x)` in src/**/*.css), resolves each through
// the look table (theme-tokens.js with looks.ts laid over it, the one palette source) and the sheets' own :root declarations (var() chains and srgb color-mix), and measures it
// on the card (--surface), the raised fills (--surface-2, --surface-3) and the page (--bg). WCAG 1.4.3: 4.5:1. The pairs under it today are listed in tests/contrast-baseline.json,
// which may only lose names (scripts/frozen.mjs); a new pair under 4.5:1 fails tests/contrast-pairs.test.ts. Node only.
//   node scripts/contrast-pairs.mjs          prints the table's failures
//   node scripts/contrast-pairs.mjs --write  writes today's failures as the baseline (only on a day the list shrinks)
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const GROUNDS = ['surface', 'surface-2', 'surface-3', 'bg'];
export const NEED = 4.5;
export const BASELINE = 'tests/contrast-baseline.json';
/** Inks that are never words on a ground: each paints a word on its own fill, which is the ground it is judged on (the button, the badge, the toggle's knob), so a card or the page under it is not. */
export const ON_A_FILL = { 'on-accent': 'words on an accent-filled button', 'on-danger': 'words on a danger-filled button', 'on-caution': 'words on a caution fill', 'on-straw': 'words on the straw fills of the kidney Sodium bar (tests/kidney-bar-contrast.test.ts)', white: 'words on a coloured fill or the figure', surface: 'words cut out of a filled badge', 'stage-bg': 'words cut out of a filled tag' };
/** Inks that are words only on a ground of their own, judged on that ground and no other: the red wale words (endo.css) are drawn only on the scope's dark screen. */
export const ON_OWN_GROUND = { 'red-wale': 'scope-bg' };
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');

/** The custom properties every `color:` declaration reads first (`color: var(--x)` or `var(--x, …)`), from stylesheet texts. */
export function inksOf(texts) {
  const out = new Set();
  for (const t of texts) for (const m of strip(t).matchAll(/(?<![\w-])color:\s*var\(\s*--([\w-]+)\s*[,)]/g)) out.add(m[1]);
  return out;
}

/** The custom properties declared in rules whose selector is exactly :root (the values every look shares unless the table overrides them). */
export function rootDecls(texts) {
  const out = {};
  for (const t of texts) for (const m of strip(t).matchAll(/(?:^|[}\s;])\s*:root\s*\{([^{}]*)\}/g)) for (const d of m[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim();
  return out;
}

const hex = (s) => { const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s); if (!h) return null; let x = h[1]; if (x.length === 3) x = [...x].map((c) => c + c).join(''); const n = parseInt(x, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; };
const rgb = (s) => { const m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s); if (!m) return null; const a = m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; };
/** Split a comma list at depth 0. */
const args = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };

/** A colour value as [r, g, b, a] (0 to 255, alpha 0 to 1), following var() chains through `vars`; null when it cannot be read. */
export function resolve(value, vars, depth = 0) {
  if (value == null || depth > 20) return null;
  const v = String(value).trim();
  const c = hex(v) ?? rgb(v);
  if (c) return c;
  if (v === 'transparent') return [0, 0, 0, 0];
  if (v === 'white' || v === '#fff') return [255, 255, 255, 1];
  if (v === 'black') return [0, 0, 0, 1];
  const vr = /^var\(\s*--([\w-]+)\s*(?:,\s*([\s\S]+))?\)$/.exec(v);
  if (vr) return resolve(vars[vr[1]], vars, depth + 1) ?? (vr[2] ? resolve(vr[2], vars, depth + 1) : null);
  const mix = /^color-mix\(\s*in\s+srgb\s*,([\s\S]+)\)$/.exec(v);
  if (mix) {
    const [a, b] = args(mix[1]);
    if (!a || !b) return null;
    const part = (s) => { const m = /^([\s\S]+?)\s+([\d.]+)%$/.exec(s); return m ? [m[1], +m[2] / 100] : [s, null]; };
    const [ca, pa] = part(a), [cb, pb] = part(b);
    const p = pa ?? (pb == null ? 0.5 : 1 - pb);
    const A = resolve(ca, vars, depth + 1), B = resolve(cb, vars, depth + 1);
    if (!A || !B) return null;
    // (premultiplied, as CSS mixes)
    const al = A[3] * p + B[3] * (1 - p);
    if (al === 0) return [0, 0, 0, 0];
    return [0, 1, 2].map((i) => (A[i] * A[3] * p + B[i] * B[3] * (1 - p)) / al).concat(al);
  }
  return null;
}

const lum = ([r, g, b]) => { const f = (x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const flat = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]));
/** WCAG ratio of `fg` laid over the opaque `bg`, to 2 places. */
export function ratio(fg, bg) { const B = flat(bg, [0, 0, 0, 1]), a = lum(flat(fg, B)), b = lum(B); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100; }

/** Every ink on every ground in every look: { rows: [{ look, ink, ground, ratio }], unread: [look ink] }. */
export async function contrastPairs(root = '.') {
  const files = execFileSync('git', ['ls-files', 'src/*.css', 'src/**/*.css'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const texts = files.map((f) => readFileSync(`${root}/${f}`, 'utf8'));
  const inks = [...inksOf(texts)].sort(), base = rootDecls(texts);
  await import('../src/looks/looks.ts');
  const { LOOK_IDS, tokensOfLook } = await import('../src/ui/charts/looks2d/theme-tokens.js');
  const rows = [], unread = [];
  for (const look of LOOK_IDS) {
    const vars = { ...base, ...Object.fromEntries(Object.entries(tokensOfLook(look)).filter(([, v]) => v != null)) };
    for (const ink of inks.filter((k) => !(k in ON_A_FILL))) {
      const fg = resolve(`var(--${ink})`, vars);
      if (!fg) { unread.push(`${look} ${ink}`); continue; }
      for (const g of ON_OWN_GROUND[ink] ? [ON_OWN_GROUND[ink]] : GROUNDS) { const bg = resolve(`var(--${g})`, vars); if (bg) rows.push({ look, ink, ground: g, ratio: ratio(fg, bg) }); }
    }
  }
  return { rows, unread, inks };
}

export const keyOf = (r) => `${r.look} ${r.ink} on ${r.ground}`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const { rows, unread, inks } = await contrastPairs();
  const bad = rows.filter((r) => r.ratio < NEED);
  if (process.argv[2] === '--write') {
    writeFileSync(BASELINE, JSON.stringify({ _note: 'Text colours under 4.5:1 on a ground today (scripts/contrast-pairs.mjs). Frozen: names only leave (scripts/frozen.mjs). Each is a fix for the palette, not a licence.', failing: bad.map(keyOf).sort() }, null, 1) + '\n');
    console.log(`wrote ${BASELINE}: ${bad.length}`);
  } else {
    console.log(`${inks.length} inks, ${rows.length} pairs, ${bad.length} under ${NEED}, ${unread.length} unread`);
    for (const r of bad) console.log(`${keyOf(r)}: ${r.ratio}`);
    if (unread.length) console.log('unread:', unread.join(', '));
  }
}
