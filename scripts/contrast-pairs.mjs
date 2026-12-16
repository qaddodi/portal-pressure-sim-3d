// Contrast of every text colour the stylesheets paint, in every look, on every ground a card or the page gives it (4 Dec UI review, C-17). The bench in src/ui/debug/contrast.ts
// measures four inks on two grounds; the app paints about thirty. This reads the inks from the sheets themselves (every `color: var(--x)` in src/**/*.css), resolves each through
// the look table (theme-tokens.js with looks.ts laid over it, the one palette source) and the sheets' own :root declarations (var() chains and srgb color-mix), and measures it
// on the card (--surface), the raised fills (--surface-2, --surface-3) and the page (--bg). WCAG 1.4.3: 4.5:1. The pairs under it today are listed in tests/contrast-baseline.json,
// which may only lose names (scripts/frozen.mjs); a new pair under 4.5:1 fails tests/contrast-pairs.test.ts. Node only.
// An ink the walk cannot read FAILS the test (16 Dec review, COL-03: 95 pairs were printed as "unread" and never failed it): it reads inks that a component sheet declares on its own selector (`--c-ink`, `--site`, `--na-*`), inks
// the code writes from a look token (PROVIDERS: labels, captions), and names the few that are any colour at run time (RUNTIME_INKS, in tests/contrast-quarantine.json with an owner). Still true: every ink is judged on four
// generic grounds, not on the ground its own rule paints on (a full pair inventory is the review's COL-03 fix).
//   node scripts/contrast-pairs.mjs          prints the table's failures
//   node scripts/contrast-pairs.mjs --write  writes today's failures as the baseline (only on a day the list shrinks)
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const GROUNDS = ['surface', 'surface-2', 'surface-3', 'bg'];
export const NEED = 4.5;
export const BASELINE = 'tests/contrast-baseline.json';
/** Inks that are never words on a ground: each paints a word on its own fill, which is the ground it is judged on (the button, the badge, the toggle's knob), so a card or the page under it is not. */
export const ON_A_FILL = { 'on-accent': 'words on an accent-filled button', 'on-danger': 'words on a danger-filled button', 'on-caution': 'words on a caution fill', 'on-straw': 'words on the straw fills of the kidney Sodium bar (tests/kidney-bar-contrast.test.ts)', white: 'words on a coloured fill or the figure', surface: 'words cut out of a filled badge', 'stage-bg': 'words cut out of a filled tag' };
/** Inks that are any colour at run time, so no sheet and no setter gives them one value: each is judged on the values it can be read to have and named, with its reason, in tests/contrast-quarantine.json `unjudged`
 *  (c-ink: the custom tone of a figure label, `--cl-tone`, set by a slide per card; vc: a printed number's series ink, ui/text/series-tone.ts; lb-vtint: a reading's tint, scene/labels/roll.ts). */
/** Inks that are words only on a ground of their own, judged on that ground and no other: the red wale words (endo.css) are drawn only on the scope's dark screen. */
export const ON_OWN_GROUND = { 'red-wale': 'scope-bg', 'endo-ink': 'scope-bg', 'endo-ink-3': 'scope-bg' };   // (endo-ink: drawn only inside .endo-screen, whose ground is --scope-bg: endo.css:39-41)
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
    // (a share can be a look token, `var(--site-k)` = 66%, so a word whose mix is written once reads each look's own number)
    const share = (s) => s.replace(/\s+var\(\s*--([\w-]+)\s*(?:,\s*([\d.]+%)\s*)?\)$/, (m, k, fb) => (/^[\d.]+%$/.test(vars[k] ?? '') ? ` ${vars[k]}` : fb ? ` ${fb}` : m));
    const part = (s) => { const m = /^([\s\S]+?)\s+([\d.]+)%$/.exec(share(s)); return m ? [m[1], +m[2] / 100] : [s, null]; };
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


/** The inks the code writes from a look (so no stylesheet declares them) come from the setters themselves, never a copy: scene/labels/type.ts lookVars (--lb-*) and scene/labels/cath.ts cathLook (--cl-*, the readings' inks).
 *  The three caption layers set `--cc-ink` from the look's `text-3` (scene/{circuit,lobule,sinusoid}/*Captions.tsx: tests/contrast-pairs.test.ts reads each file for it). */
export const CAPTION_INK = 'text-3';
export const CAPTION_FILES = ['src/scene/circuit/CircuitCaptions.tsx', 'src/scene/lobule/LobuleCaptions.tsx', 'src/scene/sinusoid/SinusoidCaptions.tsx'];

/** Every value a component sheet gives a custom property on a selector of its own (`.cl[data-tone="free"] { --c-ink: … }`), by name. A :root rule is `rootDecls`. */
export function scopedDecls(texts) {
  const out = {};
  for (const t of texts) for (const m of strip(t).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    if (/^\s*:root\s*$/.test(m[1])) continue;
    for (const d of m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)) (out[d[1]] ??= new Set()).add(d[2].trim());
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
}

/** `value` with every `var(--n)` that only a component declares replaced by each of n's declared values (every combination, depth 5), as strings for `resolve`. */
export function expand(value, vars, scoped, depth = 0) {
  const m = [...value.matchAll(/var\(\s*--([\w-]+)\s*(?:,[^()]*(?:\([^()]*\))?[^()]*)?\)/g)].find((x) => !(x[1] in vars) && scoped[x[1]]);
  if (!m || depth > 5) return [value];
  return scoped[m[1]].flatMap((alt) => expand(value.slice(0, m.index) + alt + value.slice(m.index + m[0].length), vars, scoped, depth + 1));
}

/** Every concrete colour the ink can be in one look: its look/root value, else each value a component sheet declares for it; `lost` counts the values that could not be read (an ink with any is unread, whole). */
export function colours(name, vars, scoped) {
  const direct = resolve(`var(--${name})`, vars);
  if (direct) return { found: [direct], lost: 0 };
  const all = (scoped[name] ?? []).flatMap((val) => expand(val, vars, scoped)).map((v) => resolve(v, vars));
  return { found: all.filter(Boolean), lost: all.filter((c) => !c).length };
}

/** An ink a component sheet only ever sets to one of the on-a-fill inks (`--na-own-ink: var(--on-straw)`): it is words on that fill too, judged where `on-straw` is judged (ON_A_FILL). */
export const aliasOfFill = (ink, scoped) => !!scoped[ink]?.length && scoped[ink].every((v) => { const m = /^var\(\s*--([\w-]+)\s*\)$/.exec(v); return !!m && m[1] in ON_A_FILL; });

/**
 * The inks that are set at run time, each with every value it can be set to in one look (16 Dec review, the three that were "unjudged"). A word that wears one is judged on the worst of them:
 *  c-ink   a figure card's custom tone as words: the ink twin of every station colour (`--tr-*`: toneOf in scene/labels/figure-cards.ts reads `--tr-<tone>-ink`) and the accent's;
 *  vc      a printed number's series ink, `var(--tr-x-ink)` for every series of the charts' table (ui/text/series-tone.ts);
 *  lb-vtint a stent point's number tinted by its velocity (scene/labels/stent-reads.ts pointTint): swept over the velocity lens's whole ramp against several normal ranges.
 * An ink a new station or series adds without a twin that clears 4.5:1 fails here.
 */
export async function runtimeInks(look, vars) {
  const { READING_COLOUR } = await import('../src/ui/charts/plot/reading-colours.generated.js');
  const { pointTint } = await import('../src/scene/labels/stent-reads.ts');
  const trs = Object.keys(vars).filter((k) => /^tr-[a-z]+$/.test(k));
  const tints = [];
  for (let vel = 0; vel <= 200; vel += 4) for (const nv of [[10, 40], [20, 60], [30, 100], [5, 15]]) { const t = pointTint(vel, nv, look); if (t) tints.push(t); }
  return {
    'c-ink': [...trs.map((t) => (`${t}-ink` in vars ? `var(--${t}-ink)` : `var(--${t})`)), 'var(--accent-ink)'],
    vc: [...new Set(Object.values(READING_COLOUR))].map((t) => `var(${t}-ink)`),
    'lb-vtint': tints,
  };
}

/** Every ink on every ground in every look: { rows: [{ look, ink, ground, ratio }], unread: [look ink] }. */
export async function contrastPairs(root = '.') {
  const files = execFileSync('git', ['ls-files', 'src/*.css', 'src/**/*.css'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  const texts = files.map((f) => readFileSync(`${root}/${f}`, 'utf8'));
  const inks = [...inksOf(texts)].sort(), base = rootDecls(texts), scoped = scopedDecls(texts);
  await import('../src/looks/looks.ts');
  const { LOOK_IDS, tokensOfLook } = await import('../src/ui/charts/looks2d/theme-tokens.js');
  const { lookVars } = await import('../src/scene/labels/type.ts'), { cathLook } = await import('../src/scene/labels/cath.ts');
  const rows = [], unread = [];
  for (const look of LOOK_IDS) {
    const tokens = Object.fromEntries(Object.entries(tokensOfLook(look)).filter(([, v]) => v != null));
    // (the inks the code writes from a look get the setters' own values, so a component rule that reads one, `--c-ink: var(--cl-hv-ink)`, resolves)
    const vars = { ...base, ...tokens, ...Object.fromEntries(Object.entries({ ...lookVars(look, {}), ...cathLook(look) }).map(([k, v]) => [k.slice(2), v])), 'cc-ink': tokens[CAPTION_INK] };
    const runtime = await runtimeInks(look, vars);
    for (const ink of inks.filter((k) => !(k in ON_A_FILL) && !aliasOfFill(k, scoped))) {
      let { found, lost } = colours(ink, vars, scoped);
      if (runtime[ink]) { const rt = runtime[ink].map((v) => resolve(v, vars)); found = [...(ink === 'c-ink' ? found : []), ...rt.filter(Boolean)]; lost = rt.filter((c) => !c).length; }
      if (!found.length || lost) { unread.push(`${look} ${ink}`); if (!found.length) continue; }
      for (const g of ON_OWN_GROUND[ink] ? [ON_OWN_GROUND[ink]] : GROUNDS) {
        const bg = resolve(`var(--${g})`, vars);
        // (an ink with several declared values is judged by its worst one)
        if (bg) rows.push({ look, ink, ground: g, ratio: Math.min(...found.map((fg) => ratio(fg, bg))) });
      }
    }
  }
  return { rows, unread, inks };
}

export const keyOf = (r) => `${r.look} ${r.ink} on ${r.ground}`;
export const QUARANTINE = 'tests/contrast-quarantine.json';

/**
 * What a walk's result means against the two lists (the frozen baseline and the quarantine): the pairs under 4.5:1 that neither names (`fresh`), the unread inks the quarantine does not name as run-time colours (`unread`),
 * the quarantine's failing pairs that now pass or no longer exist (`stale`: delete them, the list only shrinks) and the names it holds for inks that are no longer unread (`staleUnjudged`).
 * Pure, so tests/guards-bite.test.ts can feed it a pair that fails and an ink that cannot be read and see both caught.
 */
export function judgeContrast({ rows, unread }, baseline, quarantine) {
  const known = new Set([...(baseline.failing ?? []), ...(quarantine.failing ?? [])]);
  const under = rows.filter((r) => r.ratio < NEED).map(keyOf);
  const unjudged = quarantine.unjudged ?? {};
  const unreadInks = new Set(unread.map((k) => k.split(' ')[1]));
  return {
    fresh: under.filter((k) => !known.has(k)),
    unread: unread.filter((k) => !(k.split(' ')[1] in unjudged)),
    stale: (quarantine.failing ?? []).filter((k) => !under.includes(k)),
    staleUnjudged: Object.keys(unjudged).filter((i) => !unreadInks.has(i)),
  };
}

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
