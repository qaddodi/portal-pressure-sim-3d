// Three stylesheet ratchets (lint rules `raw-space`, `type-ladder`, `instrument-prefix`; review 3 Dec: R11, R5, R4). Each counts per stylesheet and may only go DOWN; the allowances are frozen files
// (scripts/frozen.mjs): scripts/lint-raw-space.json, tests/type-ratchet.json, scripts/lint-instrument-prefix.json. `node scripts/lint.mjs --update` lowers them, nothing raises them.
// Pure functions here (tests/css-ratchets.test.ts pins them); scripts/lint.mjs runs them. Targets: docs/approved/type.md (the ladder) and docs/approved/instruments-own-look.md.

const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const noVar = (v) => v.replace(/var\((?:[^()]|\([^()]*\))*\)/g, ' ');
/** every `prop: value` declaration whose property matches `prop` (a regex source), value cut at `;` or `}` and `!important` dropped */
function decls(css, prop) {
  return [...css.matchAll(new RegExp(`(?<![\\w-])(${prop}):\\s*([^;{}]*)`, 'g'))].map((m) => ({ prop: m[1], value: m[2].replace(/!important\s*$/i, '').trim() }));
}
/** stylesheets under src/ that are ours to judge (the vendored engine and generated sheets are not) */
export const ratchetExempt = (p) => p.startsWith('src/engine/') || /\.generated\./.test(p);
export const isRatchetSheet = (p) => p.endsWith('.css') && p.startsWith('src/') && !ratchetExempt(p);

// ---- R11: raw-space -------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The 4px scale, tokens.css `--sp-1..--sp-12`, and 0. A padding, margin or gap whose value states a px length off it is raw (a token, `auto`, %, em and a calc on a token are not looked at). One count per declaration. */
export const SPACE_SCALE = new Set([0, 4, 8, 12, 16, 24, 32, 48]);
const SPACE_PROP = '(?:padding|margin)(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?|gap|row-gap|column-gap|grid-gap';
export function rawSpaceOf(text) {
  let n = 0;
  for (const d of decls(stripComments(text), SPACE_PROP)) {
    const px = [...noVar(d.value).matchAll(/(?<![\w.])(-?(?:\d*\.\d+|\d+))px\b/g)].map((m) => Math.abs(Number(m[1])));
    if (px.some((v) => !SPACE_SCALE.has(v))) n++;
  }
  return n;
}
export const rawSpaceExempt = (p) => ratchetExempt(p) || p.endsWith('ui/styles/tokens.css');

// ---- R5: the type ladder --------------------------------------------------------------------------------------------------------------------------------------------------------------------
export const TYPE_KINDS = ['px-size', 'fs-token', 's-token', 'weight', 'tracking'];
const WEIGHT_OK = new Set(['400', '500', '600']);
const TRACK_OK = /^(0|0?\.?0+(?:px|em)?|normal|inherit|initial|unset|var\(--caps-ls\)|var\(--ls-tight\)|var\(--lb-track-organ\))$/;
/** per kind: px-size (a font-size or font shorthand stating px), fs-token (`var(--fs-*)`, the 2D ladder), s-token (`var(--s-*)`, the presenter ladder), weight (not 400/500/600) and tracking (not 0, --caps-ls, --ls-tight) */
export function typeLadderOf(text) {
  const css = stripComments(text);
  const out = {};
  const add = (k) => { out[k] = (out[k] ?? 0) + 1; };
  for (const d of decls(css, 'font-size')) if (/(?<![\w.])-?(?:\d*\.\d+|\d+)px\b/.test(noVar(d.value))) add('px-size');
  for (const d of decls(css, 'font')) {
    const v = noVar(d.value);
    if (/(?<![\w.])(?:\d*\.\d+|\d+)px(?:\s*\/|\s|$)/.test(v)) add('px-size');
    const w = v.match(/^(?:(?:italic|oblique|normal)\s+)*(\d{3}|bold|bolder|lighter)(?:\s|$)/);
    if (w && !WEIGHT_OK.has(w[1])) add('weight');
  }
  for (const _ of css.matchAll(/var\(--fs-/g)) add('fs-token');
  for (const _ of css.matchAll(/var\(--s-[a-z]/g)) add('s-token');
  for (const d of decls(css, 'font-weight')) { const v = d.value; if (/^(var\(|inherit|initial|unset|normal)/.test(v)) continue; if (!WEIGHT_OK.has(v)) add('weight'); }
  for (const d of decls(css, 'letter-spacing')) if (!TRACK_OK.test(d.value)) add('tracking');
  return out;
}

// ---- R4: instrument class prefixes outside the owner's folder ----------------------------------------------------------------------------------------------------------------------------
/** instrument -> { prefixes its classes start with, the folder that owns them }. `.fs-` is not a class in the code: Fibroscan's are `.fibroscan-`; IR's are `.ir-` and `.hvpg-`. */
export const INSTRUMENTS = {
  doppler: { prefixes: ['dop'], folder: 'src/ui/tests/doppler/' },
  endo: { prefixes: ['endo'], folder: 'src/ui/tests/endo/' },
  abdomen: { prefixes: ['ab'], folder: 'src/ui/tests/abdomen/' },
  ir: { prefixes: ['ir', 'hvpg'], folder: 'src/ui/tests/ir/' },
  readouts: { prefixes: ['rp'], folder: 'src/ui/tests/readouts/' },
  fibro: { prefixes: ['fibroscan'], folder: 'src/ui/tests/fibro/' },
  trials: { prefixes: ['trials'], folder: 'src/ui/trials/' },
};
export const INSTRUMENT_KINDS = Object.keys(INSTRUMENTS);
export function instrumentPrefixOf(text, path) {
  const css = stripComments(text);
  const out = {};
  for (const [name, { prefixes, folder }] of Object.entries(INSTRUMENTS)) {
    if (path.startsWith(folder)) continue;
    // (a class anywhere in a compound counts, `.instrument-view.dop` and `.x.dop-y` as much as `.dop-y`, and so does the bare root, `.dop`: the Doppler's move found two such rules this missed)
    const n = [...css.matchAll(new RegExp(`\\.(?:${prefixes.join('|')})(?:-[a-z][\\w-]*)?(?![\\w-])`, 'g'))].length;
    if (n) out[name] = n;
  }
  return out;
}

// ---- shared: counts, judge, lower -----------------------------------------------------------------------------------------------------------------------------------------------------------
/** The three rules' counts for a list of { path, text }: { rawSpace: {path: n}, type: {path: {kind: n}}, instrument: {path: {name: n}} } (a file with no hit is absent). */
export function ratchetCounts(files) {
  const rawSpace = {}, type = {}, instrument = {};
  for (const { path, text } of files) {
    if (!isRatchetSheet(path)) continue;
    if (!rawSpaceExempt(path)) { const n = rawSpaceOf(text); if (n) rawSpace[path] = n; }
    const t = typeLadderOf(text); if (Object.keys(t).length) type[path] = t;
    const i = instrumentPrefixOf(text, path); if (Object.keys(i).length) instrument[path] = i;
  }
  return { rawSpace, type, instrument };
}
const entries = (v) => (typeof v === 'number' ? { '': v } : v ?? {});
/** over: each file (and kind) with more than its allowance (0 when unlisted); under: each with fewer (a prompt to lower it) */
export function judgeRatchet(counts, allow) {
  const over = [], under = [];
  for (const [p, c] of Object.entries(counts)) { const a = entries(allow[p]); for (const [k, n] of Object.entries(entries(c))) if (n > (a[k] ?? 0)) over.push({ path: p, kind: k, count: n, allowed: a[k] ?? 0 }); }
  for (const [p, a] of Object.entries(allow)) { const c = entries(counts[p]); for (const [k, m] of Object.entries(entries(a))) if ((c[k] ?? 0) < m) under.push({ path: p, kind: k, count: c[k] ?? 0, allowed: m }); }
  return { over, under };
}
/** the allowances lowered to what stands now (never raised; a file or kind with none left is dropped) */
export function lowerRatchet(counts, allow) {
  const out = {};
  for (const p of Object.keys(allow).sort()) {
    if (typeof allow[p] === 'number') { const n = Math.min(counts[p] ?? 0, allow[p]); if (n) out[p] = n; continue; }
    const e = {};
    for (const [k, m] of Object.entries(allow[p])) { const n = Math.min(counts[p]?.[k] ?? 0, m); if (n) e[k] = n; }
    if (Object.keys(e).length) out[p] = e;
  }
  return out;
}
export const sortedCounts = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
export const RATCHET_FILES = { rawSpace: 'scripts/lint-raw-space.json', type: 'tests/type-ratchet.json', instrument: 'scripts/lint-instrument-prefix.json' };
export const RATCHET_RULE = { rawSpace: 'raw-space', type: 'type-ladder', instrument: 'instrument-prefix' };
export const RATCHET_HINT = {
  rawSpace: 'a gap, padding or margin is --sp-1 (4), --sp-2 (8), --sp-3 (12), --sp-4 (16), --sp-6 (24), --sp-8 (32) or --sp-12 (48)',
  type: 'sizes are the role tokens, weights 400/500/600, tracking 0, --caps-ls or --ls-tight (docs/approved/type.md)',
  instrument: "an instrument's classes are styled in its own folder, one sheet (docs/approved/instruments-own-look.md)",
};
