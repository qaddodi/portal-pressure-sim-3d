// @ts-check

// The resolver for chart looks written in code (docs/chart-looks-in-code-plan.md §2). A piece of a chart's model that carries data-look="<key>"
// gets its look from the table (LOOKS, index.js) and the chart's context, never from the page's style. Nothing here reads a style, a
// layout or a canvas: the context is built from the attributes on <html>, two media queries and what the chart itself hands over.
//
// Order for one piece: take what the parent passes down (SVG inherits fill, stroke, font…), apply the entry's base, then each `when` row
// that matches, in list order (a later row wins; there is no specificity), then the attributes the builder wrote where the entry left a
// property alone, then turn every value into a number or a colour. The answer is shaped as the page's computed style was, so svg-gl's
// lookOf makes the same record from it: { raw, o, tr, trT }.
//
// Built for the node unit tests too: this file loads with no page.
import { clamp01 } from '../num.js';
import { mixColor, parseCssColor } from '../css-color.js';
import { D_FLIP, D_SMALL, D_SURFACE, EASE_ARRIVE, cssCurve } from '../ease.js';
import { HOSTS } from './index.js';
import { tokensFor as themeTokens } from '../theme-tokens.js';
import { reduced } from '../../../tests/kit/motion.js';
/** @import { Val, Props, Entry, Row, Ctx, Local } from './types.d.ts' */
/** @typedef {Record<string, string> | null | undefined} Params @typedef {Record<string, unknown> & { ease?: Record<string, unknown> }} Out */

const MAGENTA = 'rgb(255, 0, 255)';   // colour-exempt: (a colour or a key the table lacks: seen at once in a dev build)
const warned = new Set();   // alloc-rare: one entry for each missing key or token, kept
function report(/** @type {string} */ what) {
  if (warned.has(what)) return;
  warned.add(what);
  if (typeof console === 'object') console.warn(`chart-looks: ${what}`);
}

// ── Where the theme tokens come from ──
// theme-tokens.js's tokensFor(ctx): a { name: CSS colour } map for the look (theme, palette, view) the ctx names. setTokenSource replaces it (tests).
let tokensFor = /** @type {(ctx: Ctx) => Record<string, string>} */ (themeTokens);
const tokenMaps = /** @type {Map<string, Record<string, string>>} */ (new Map());   // alloc-rare: one map for each look, kept until the memo is cleared
/** Sets where tokens come from: fn(ctx) → { token name: CSS colour string }. */
export function setTokenSource(/** @type {(ctx: Ctx) => Record<string, string>} */ fn) { tokensFor = fn; tokenMaps.clear(); memo.clear(); }
function tokensOf(/** @type {Ctx} */ ctx) {
  const k = `${ctx.theme}|${ctx.dark}|${ctx.palette}|${ctx.view}`;
  let m = tokenMaps.get(k);
  if (!m) tokenMaps.set(k, m = withVarsResolved(tokensFor(ctx) || {}));
  return m;
}
// A token written as another token ('vein-portal': 'var(--tour-portal)', a color-mix of var()s) is read through the same map, as the page's
// cascade would, so the colour parser never sees a var(): it cannot read one, and the piece fell to MAGENTA (the Blood into the liver card's
// Portal vein bar). A var() with no token takes its fallback, else stays (and reports where it is used).
const VAR_RE = /var\(\s*--([\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g;
export function withVarsResolved(/** @type {Record<string, string>} */ src) {
  const out = { ...src };
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (const n in out) {
      const v = out[n];
      if (typeof v !== 'string' || !v.includes('var(')) continue;
      const r = v.replace(VAR_RE, (/** @type {string} */ all, /** @type {string} */ name, /** @type {string | undefined} */ fb) =>
        (name !== n && typeof out[name] === 'string' ? out[name] : fb != null ? fb.trim() : all));
      if (r !== v) { out[n] = r; changed = true; }
    }
    if (!changed) break;
  }
  return out;
}

// ── The context ──
let viewNow = 'anatomic';
const mq = (/** @type {string} */ q) => (typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(q).matches : false);
/**
 * The context of one chart now. local: what the chart handed over ({ host, layout, in, boxW, scale, svk }). The look comes from the
 * attributes on <html> (looks.js writes data-theme and data-palette) and the device's own dark mode, as theme-epoch.js watches them.
 * Made when a drawing is placed or its looks are read again (rest passes), never in a frame.
 * @param {Local|null} [local] @returns {Ctx}
 */
export function makeCtx(local = null) {
  const root = typeof document === 'object' ? document.documentElement : null;
  const ra = (/** @type {string} */ n) => (root && typeof root.getAttribute === 'function' ? root.getAttribute(n) : null);
  const attr = ra('data-theme');
  const dark = attr === 'dark' || (attr !== 'light' && attr !== 'soft' && mq('(prefers-color-scheme: dark)'));
  const theme = attr === 'light' || attr === 'soft' || attr === 'dark' ? attr : dark ? 'dark' : 'light';
  const l = local || /** @type {Local} */ ({});   // (palette: none is Dark itself; a default of 'navy' here made every chart wear Navy's colours in Dark)
  const c = {
    theme, dark, palette: ra('data-palette') || '', view: l.view || viewNow, motion: reduced() ? 'reduce' : 'full',
    host: l.host || '', layout: l.layout || '', in: l.in || '', boxW: l.boxW || 0, scale: l.scale || NO_SCALE, svk: l.svk || 1, fit: l.fit || 1, dk: l.dk || 1, lad: l.lad || 1, hostPx: 12, sig: '',
  };
  c.hostPx = l.px && l.px > 0 ? l.px : HOSTS[c.host] ? HOSTS[c.host](c) : 12;   // (px: the size a fitted chart is drawn in, flow-time, curve and course: its host's size, grown to keep the type readable on a zoomed card)
  c.sig = ctxSig(c);
  return c;
}
const NO_SCALE = /** @type {Record<string, number>} */ ({});
function ctxSig(/** @type {Omit<Ctx, 'sig'>} */ c) {
  let s = `${c.theme}${c.dark ? 'd' : ''}|${c.palette}|${c.view}|${c.motion}|${c.host}|${c.layout}|${c.in}|${c.svk}|${c.fit}|${c.dk}|${c.lad}|${c.hostPx}`;
  for (const k in c.scale) s += `|${k}=${c.scale[k]}`;
  return s;
}
/** A context made from a ctx, with some fields replaced (the node tests use this to ask the same piece under another look). */
export function withCtx(/** @type {Ctx} */ c, /** @type {Partial<Ctx>} */ over) { const n = { ...c, ...over }; n.sig = ctxSig(n); return n; }

// ── Values ──
const f6 = (/** @type {number} */ v) => (Math.round(clamp01(v) * 1e6) / 1e6);
const colourString = (/** @type {number[]} */ c) => `color(srgb ${f6(c[0])} ${f6(c[1])} ${f6(c[2])} / ${f6(c[3])})`;
function num(/** @type {unknown} */ v) { return typeof v === 'number' ? v : 0; }
/** One value node to a number, a colour string, an array or an ease record, for ctx and the piece's params. */
/** @returns {unknown} */
function val(/** @type {Val} */ v, /** @type {Ctx} */ ctx, /** @type {Params} */ params) {
  if (Array.isArray(v)) return v.map((x) => val(x, ctx, params));   // (a dash list: each length may be a max() or an em)
  if (v === null || typeof v !== 'object') return v;
  switch (v.k) {
    case 'tok': {
      const c = tokensOf(ctx)[v.n];
      if (c == null) { report(`no token "${v.n}" for ${ctx.theme}/${ctx.palette}/${ctx.view}`); return MAGENTA; }
      return c;
    }
    case 'param': {
      const name = params && params[v.n];
      if (name == null) { report(`no data-p-${v.n} on a piece that asks for it`); return MAGENTA; }
      const T = tokensOf(ctx);
      const c = (v.ink && T[`${name}-ink`]) || T[name];
      if (c == null) { report(`no token "${name}" (data-p-${v.n}) for ${ctx.theme}/${ctx.palette}/${ctx.view}`); return MAGENTA; }
      return c;
    }
    case 'mix': {
      const m = mixColor(v.space, /** @type {string} */ (val(v.a, ctx, params)), v.pct, /** @type {string} */ (val(v.b, ctx, params)), v.pctB);
      if (!m) { report(`a colour mix that cannot be read (${v.space})`); return MAGENTA; }
      return colourString(m);
    }
    case 'px': return v.n;
    case 'em': return v.n * ctx.hostPx;
    case 'own': return `${v.n}em`;   // (the piece's own font size: svg-gl's lookOf takes an em letter spacing against it)
    case 'svk': return num(val(v.x, ctx, params)) * ctx.svk;
    case 'scale': {
      const s = ctx.scale[v.name];
      if (s == null) { report(`no card scale "${v.name}" in the context of host "${ctx.host}"`); return 0; }
      return s * v.m;
    }
    case 'fn': {
      const a = v.a.map((x) => num(val(x, ctx, params)));
      return v.f === 'max' ? Math.max(...a) : v.f === 'min' ? Math.min(...a) : Math.min(Math.max(a[1], a[0]), a[2]);
    }
    case 'ease': {
      const ms = typeof v.kind === 'number' ? v.kind : v.kind === 'flip' ? D_FLIP : v.kind === 'small' ? D_SMALL : D_SURFACE;
      return { ms, delay: v.delay, ease: cssCurve(v.curve || EASE_ARRIVE) };
    }
    default: return v;
  }
}

const absent = (/** @type {unknown} */ v) => v === undefined || v === null || v === false || v === '';
function same(/** @type {unknown} */ want, /** @type {unknown} */ have) {
  if (want === false) return absent(have);
  if (want === true) return !absent(have);
  return have === want;
}
function matches(/** @type {Record<string, unknown>} */ cond, /** @type {Ctx} */ ctx, /** @type {Record<string, unknown>} */ state) {
  for (const f in cond) {
    const want = cond[f];
    let have;
    switch (f) {
      case 'minW': if (!(ctx.boxW >= /** @type {number} */ (want))) return false; continue;
      case 'maxW': if (!(ctx.boxW <= /** @type {number} */ (want))) return false; continue;
      case 'dark': have = ctx.dark; break;
      case 'host': case 'layout': case 'theme': case 'palette': case 'view': case 'motion': have = ctx[/** @type {keyof Ctx} */ (f)]; break;
      case 'in': have = ctx.in; break;
      default: have = state[f];
    }
    if (Array.isArray(want)) { let ok = false; for (const w of want) if (same(w, have)) { ok = true; break; } if (!ok) return false; } else if (!same(want, have)) return false;
  }
  return true;
}

// ── Applying props ──
// The names an entry is written with → the CSS property names of svg-gl's PROPS, and how each is spelled as the page's computed style was.
const CSSNAME = /** @type {Record<string, string>} */ ({
  fill: 'fill', stroke: 'stroke', width: 'strokeWidth', opacity: 'opacity', fillOpacity: 'fillOpacity', strokeOpacity: 'strokeOpacity', dash: 'strokeDasharray',
  dashOffset: 'strokeDashoffset', cap: 'strokeLinecap', join: 'strokeLinejoin', size: 'fontSize', weight: 'fontWeight', anchor: 'textAnchor', letterSpacing: 'letterSpacing',
  upper: 'textTransform', paintStroke: 'paintOrder', hidden: 'visibility', none: 'display', fixed: 'vectorEffect', baseline: 'dominantBaseline', stop: 'stopColor', stopOpacity: 'stopOpacity' });
function put(/** @type {Out} */ P, /** @type {string} */ k, /** @type {Props[string]} */ v, /** @type {Ctx} */ ctx, /** @type {Params} */ params) {
  if (k === 'font') { put(P, 'weight', /** @type {Val[]} */ (v)[0], ctx, params); put(P, 'size', /** @type {Val[]} */ (v)[1], ctx, params); return; }
  if (k === 'halo') {   // paint-order: stroke, a stroke laid under the fill
    if (v === null) { P.paintStroke = false; return; }
    P.paintStroke = true;
    if (/** @type {Record<string, Val>} */ (v).stroke !== undefined) P.stroke = val(/** @type {Record<string, Val>} */ (v).stroke, ctx, params);
    if (/** @type {Record<string, Val>} */ (v).width !== undefined) P.width = val(/** @type {Record<string, Val>} */ (v).width, ctx, params);
    if (/** @type {Record<string, Val>} */ (v).join !== undefined) P.join = val(/** @type {Record<string, Val>} */ (v).join, ctx, params);
    return;
  }
  if (k === 'ease') {
    const e = P.ease || (P.ease = { opacity: null, transform: null });
    for (const c in /** @type {Record<string, Val>} */ (v)) e[c] = /** @type {Record<string, Val>} */ (v)[c] === null ? null
      : val(/** @type {Record<string, Val>} */ (v)[c], ctx, params);   // (reduced motion: a row with motion: 'reduce' sets ease: { opacity: null })
    return;
  }
  if (!(k in CSSNAME)) { report(`unknown look prop "${k}"`); return; }
  P[k] = val(/** @type {Val} */ (v), ctx, params);
}
function apply(/** @type {Out} */ P, /** @type {Props} */ props, /** @type {Ctx} */ ctx, /** @type {Params} */ params) { for (const k in props) put(P, k, props[k], ctx, params); }

const memo = /** @type {Map<string, Out>} */ (new Map());   // alloc-rare: key|context|state|params → the entry's own resolved props; kept until a look or a size change clears it

/** The props an entry gives for ctx, states (name → value) and params (name → token name): own, before inheritance. */
export function resolveProps(/** @type {Entry} */ entry, /** @type {Ctx} */ ctx, /** @type {Record<string, unknown>} */ state, /** @type {Params} */ params) {
  const P = /** @type {Out} */ ({});
  apply(P, entry.base || {}, ctx, params);
  if (entry.when) for (const [cond, props] of /** @type {Row[]} */ (entry.when)) if (matches(cond, ctx, state)) apply(P, props, ctx, params);
  return P;
}

// (Exported for the unit tests: a colour string as [r, g, b, a].)
export const colourOf = (/** @type {string} */ c) => parseCssColor(c);
