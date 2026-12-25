// Tap sizes, read from the stylesheets and the source with no browser: every control a finger or a pointer can press, the size its rules give it on an iPhone,
// an iPad and a mouse screen, and whether it clears the rule in docs/HUMANIZED-DESIGN.md section 3a (44 px on touch, 36 on a mouse; an invisible ring does not count).
// A reader of rules, not a layout engine: a height that no rule states is estimated from font size, line height, padding and border and marked as estimated.
import { readFileSync, readdirSync } from 'node:fs';
import { layoutClassOf } from '../src/ui/layout/card-rules.ts';
import { parseCss, stylesheets, splitSel, spec, cmpSpec, layerRank, type Rule } from './css-parse.ts';

export const TOUCH_MIN = 44, MOUSE_MIN = 36;
export interface Device { id: 'phone' | 'ipad' | 'mouse'; w: number; h: number; coarse: boolean }
export const DEVICES: Device[] = [
  { id: 'phone', w: 390, h: 844, coarse: true },
  { id: 'ipad', w: 820, h: 1180, coarse: true },
  { id: 'mouse', w: 1280, h: 800, coarse: false },
];

// ── media conditions ────────────────────────────────────────────────────────
const px = (s: string): number => parseFloat(s);
export function mediaOk(ctx: string, d: Device): boolean {
  if (!ctx) return true;
  for (const part of ctx.split(' && ')) {
    if (/^@(supports|layer|container)/i.test(part)) continue;
    // a rule for some screen classes (css-parse.ts layoutsOf): it applies when the device is in one of them
    const lay = /^@layout\(([^)]*)\)$/.exec(part);
    if (lay) { if (!lay[1]!.split(',').map((x) => x.trim()).includes(layoutClassOf(d.w, d.h))) return false; continue; }
    const q = part.replace(/^@media\s*/i, '').trim();
    const ors = q.split(/\s*,\s*/);
    const okOr = ors.some((alt) => {
      let neg = false, a = alt.trim();
      if (/^not\s/i.test(a)) { neg = true; a = a.replace(/^not\s+/i, ''); }
      const conds = a.split(/\s+and\s+/i);
      const ok = conds.every((c) => {
        const t = c.trim().replace(/^\(|\)$/g, '');
        let m: RegExpExecArray | null;
        if (/^(screen|all)$/i.test(t)) return true;
        if (/^print$/i.test(t)) return false;
        if ((m = /^(?:max-width)\s*:\s*([\d.]+)px/.exec(t))) return d.w <= px(m[1]!);
        if ((m = /^(?:min-width)\s*:\s*([\d.]+)px/.exec(t))) return d.w >= px(m[1]!);
        if ((m = /^(?:max-height)\s*:\s*([\d.]+)px/.exec(t))) return d.h <= px(m[1]!);
        if ((m = /^(?:min-height)\s*:\s*([\d.]+)px/.exec(t))) return d.h >= px(m[1]!);
        if ((m = /^(?:any-)?pointer\s*:\s*(\w+)/.exec(t))) return (m[1] === 'coarse') === d.coarse;
        if ((m = /^(?:any-)?hover\s*:\s*(\w+)/.exec(t))) return (m[1] === 'hover') === !d.coarse;
        if ((m = /^orientation\s*:\s*(\w+)/.exec(t))) return (m[1] === 'portrait') === (d.h >= d.w);
        if (/prefers-reduced-motion\s*:\s*reduce|prefers-contrast|forced-colors\s*:\s*active|prefers-reduced-transparency/.test(t)) return false;
        return true;   // (forced-colors: none, colour scheme, width-less features: the size does not depend on them)
      });
      return neg ? !ok : ok;
    });
    if (!okOr) return false;
  }
  return true;
}

// ── custom properties and lengths ───────────────────────────────────────────
/** The custom properties `:root` (or `html`) gives on a device: a block inside a media query counts only where the device meets it, and a later block wins (tokens.css says --hit: 36px, tap-size.css lifts it to 44 on touch). */
export function rootVars(rules: Rule[], d: Device): Map<string, string> {
  const m = new Map<string, string>();
  for (const r of rules) if (/^(:root|html)$/.test(r.sel) && mediaOk(r.ctx, d)) for (const dcl of r.decls) if (dcl.prop.startsWith('--')) m.set(dcl.prop, dcl.value);
  return m;
}
function sub(v: string, vars: Map<string, string>, depth = 0): string {
  if (depth > 6) return v;
  return v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_m, name: string, fb?: string) => sub(vars.get(name) ?? fb ?? '', vars, depth + 1));
}
/** A length in px from "34px", "var(--hit)", "calc(36px + 8px)", "2.5rem"; null when it is a percentage, auto or anything that depends on content. */
export function len(v: string | undefined, vars: Map<string, string>): number | null {
  if (v == null) return null;
  let s = sub(v.trim(), vars).replace(/\s+/g, ' ').trim();
  s = s.replace(/(-?[\d.]+)rem\b/g, (_m, n: string) => `${px(n) * 16}px`).replace(/(-?[\d.]+)em\b/g, (_m, n: string) => `${px(n) * 14}px`);
  for (let i = 0; i < 4; i++) s = s.replace(/(?:calc|min|max|clamp)\(([^()]*)\)/g, (m, inner: string) => {
    const fn = /^(min|max|clamp)/.exec(m)?.[1];
    if (fn) { const nums = inner.split(',').map((x) => numExpr(x)); if (nums.some((n) => n == null)) return m; const n = nums as number[]; return `${fn === 'min' ? Math.min(...n) : fn === 'max' ? Math.max(...n) : Math.min(Math.max(n[1]!, n[0]!), n[2]!)}px`; }
    const n = numExpr(inner); return n == null ? m : `${n}px`;
  });
  const m = /^(-?[\d.]+)(px)?$/.exec(s);
  return m ? px(m[1]!) : null;
}
function numExpr(e: string): number | null {
  const s = e.trim().replace(/px/g, '');
  if (!/^[\d.\s+\-*/()]+$/.test(s) || /[+\-*/]\s*$/.test(s)) return null;
  try { const v = Function(`"use strict";return (${s.replace(/(\d)\s*-\s*(\d)/g, '$1 - $2')})`)() as number; return Number.isFinite(v) ? Math.round(v * 100) / 100 : null; } catch { return null; }
}
const sides = (v: string, vars: Map<string, string>): [number, number, number, number] | null => {
  const parts = sub(v, vars).trim().split(/\s+/).map((p) => (p === '0' ? 0 : len(p, vars)));
  if (!parts.length || parts.length > 4 || parts.some((p) => p == null)) return null;
  const p = parts as number[];
  return p.length === 1 ? [p[0]!, p[0]!, p[0]!, p[0]!] : p.length === 2 ? [p[0]!, p[1]!, p[0]!, p[1]!] : p.length === 3 ? [p[0]!, p[1]!, p[2]!, p[1]!] : [p[0]!, p[1]!, p[2]!, p[3]!];
};

// ── selectors ───────────────────────────────────────────────────────────────
interface Compound { tag: string; classes: string[]; bad: boolean; pseudoEl: string }
const STATE = /:(hover|focus|focus-visible|focus-within|active|disabled|checked|visited|target|invalid|read-only)\b/;
function lastCompound(sel: string): { anc: string; c: Compound } | null {
  const s = sel.trim();
  if (STATE.test(s)) return null;
  const m = /(?:^|[\s>+~])([^\s>+~]+)$/.exec(s.replace(/\s*([>+~])\s*/g, ' $1 '));
  if (!m) return null;
  const last = m[1]!;
  const anc = s.slice(0, s.lastIndexOf(last)).replace(/\s+/g, ' ').trim().replace(/^(:root|html)\s*/, '');
  const pe = /::?(before|after)\b/.exec(last);
  let core = last.replace(/::?(before|after)\b/g, '').replace(/:(is|where)\(([^()]*)\)/g, '').replace(/:not\([^()]*\)/g, '').replace(/:[\w-]+(\([^()]*\))?/g, '');
  const bad = /\[/.test(core);
  core = core.replace(/\[[^\]]*\]/g, '');
  const tag = /^[a-z][\w-]*/i.exec(core)?.[0]?.toLowerCase() ?? '';
  const classes = [...core.matchAll(/\.([\w-]+)/g)].map((x) => x[1]!);
  return { anc, c: { tag, classes, bad, pseudoEl: pe?.[1] ?? '' } };
}

// ── what is tappable ────────────────────────────────────────────────────────
const TAP_TAGS = new Set(['button', 'a', 'summary', 'select', 'input', 'textarea']);
const TAP_ROLES = /^(button|tab|switch|menuitem|menuitemradio|menuitemcheckbox|checkbox|radio|option|slider|link)$/;
/** Class names put on a control in the source: a button, link, role=button/tab/switch… or anything with a click or press handler. */
/** The brace depth at a place in a tag's text, quotes skipped. */
function depthAt(body: string, at: number): number {
  let d = 0, q = '';
  for (let i = 0; i < at; i++) {
    const ch = body[i]!;
    if (q) { if (ch === q && body[i - 1] !== '\\') q = ''; continue; }
    if (ch === '"' || ch === "'" || ch === '`') q = ch; else if (ch === '{') d++; else if (ch === '}') d--;
  }
  return d;
}

export function tappableClasses(): Set<string> {
  const out = new Set<string>();
  const root = new URL('../src/', import.meta.url);
  const files: URL[] = [];
  const go = (u: URL): void => { for (const d of readdirSync(u, { withFileTypes: true })) { if (d.isDirectory()) { if (d.name !== 'engine') go(new URL(d.name + '/', u)); } else if (/\.(tsx|ts|js)$/.test(d.name) && !d.name.endsWith('.d.ts')) files.push(new URL(d.name, u)); } };
  go(root);
  const addList = (s: string): void => { for (const t of s.split(/\s+/)) if (/^[a-z_][\w-]*$/i.test(t)) out.add(t); };
  const lits = (s: string): void => { for (const m of s.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) addList(m[2]!.replace(/\$\{[^}]*\}/g, ' ')); };
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/<([a-zA-Z][\w]*)\b/g)) {
      // the opening tag, to its closing > outside braces and quotes
      let i = m.index! + m[0].length, depth = 0, q = '';
      const start = i;
      for (; i < text.length && i - start < 900; i++) {
        const ch = text[i]!;
        if (q) { if (ch === q && text[i - 1] !== '\\') q = ''; continue; }
        if (ch === '"' || ch === "'" || (ch === '`' && depth > 0)) { q = ch; continue; }
        if (ch === '{') depth++; else if (ch === '}') depth--; else if (ch === '>' && depth <= 0 && text[i - 1] !== '=') break;
      }
      const tag = m[1]!.toLowerCase(), body = text.slice(start, i);
      const role = /\brole=["']([\w-]+)["']/.exec(body)?.[1];
      const tappable = TAP_TAGS.has(tag) || (role != null && TAP_ROLES.test(role)) || /\bon(Click|PointerDown|PointerUp|MouseDown|TouchStart)=/.test(body);
      if (!tappable) continue;
      // (the tag's own className, at brace depth 0: a className inside a prop's JSX, `lead={<span className="n">}`, is a child's, not the control's)
      const cm = [...body.matchAll(/\b(?:className|class)=(?:"([^"]*)"|'([^']*)'|\{)/g)].find((x) => depthAt(body, x.index!) === 0);
      if (!cm) continue;
      if (cm[1] != null) addList(cm[1]); else if (cm[2] != null) addList(cm[2]);
      else { let d = 1, j = cm.index + cm[0].length; const s0 = j; for (; j < body.length && d > 0; j++) { if (body[j] === '{') d++; else if (body[j] === '}') d--; } lits(body.slice(s0, j - 1)); }
    }
    for (const m of text.matchAll(/\bel\(\s*['"](?:button|a|summary)['"]\s*,\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) addList(m[2]!);
    for (const m of text.matchAll(/createElement\(['"]button['"]\)[^;\n]*?className\s*=\s*['"]([^'"]+)['"]/g)) addList(m[1]!);
  }
  return out;
}

// ── the measuring ───────────────────────────────────────────────────────────
export interface Size { h: number | null; w: number | null; hEst: boolean; ringH: number | null; ringW: number | null }
export interface Control { key: string; selector: string; file: string; area: string; sizes: Record<Device['id'], Size> }
interface Row { rule: Rule; anc: string; c: Compound; spec: number[] }

const SIZE_PROPS = /^(height|min-height|width|min-width|padding(-top|-bottom|-left|-right)?|font-size|font|line-height|border(-top|-bottom)?(-width)?|border|box-sizing|aspect-ratio)$/;

export function areaOf(file: string): string {
  const f = file.replace(/^src\//, '');
  const names: [RegExp, string][] = [
    [/app-01-chrome/, 'Top bar and chrome'], [/app-02-controls/, 'Basic buttons and fields'], [/app-03-layouts/, 'Layouts'], [/app-04-presenter\.css/, 'Presenter'], [/app-05-presenter-cards/, 'Presenter and slide cards'],
    [/app-06-plate/, 'Plate'], [/app-07-floating/, 'Floating controls and instrument tabs'], [/app-08-cards/, 'Cards'], [/app-09-tests/, 'Tests card'], [/app-10-thumb-dock/, 'Phone dock'], [/app-11-deck/, 'Deck visuals'],
    [/tests-card/, 'Tests card'], [/shell/, 'Shell and menus'], [/treat/, 'Treat'], [/history|histories/, 'History'], [/case/, 'Case'], [/settings/, 'Settings'], [/bigtime/, 'Big time'], [/scope/, 'Scope card'], [/path/, 'Path card'],
  ];
  return names.find(([re]) => re.test(f))?.[1] ?? f.replace(/\.css$/, '');
}

export function measure(): { controls: Control[]; scanned: number; tappable: number } {
  const rules: Rule[] = [];
  let order = 0;
  for (const [path, css] of stylesheets()) { const r = parseCss('src/' + path, css, order); order += r.length + 1; rules.push(...r); }
  const varsOf = {} as Record<Device['id'], Map<string, string>>;
  for (const d of DEVICES) varsOf[d.id] = rootVars(rules, d);
  const tapClasses = tappableClasses();
  // every (selector part) of every rule, once
  const rows: Row[] = [];
  for (const r of rules) for (const part of splitSel(r.sel)) {
    // :is(a, b) in the last compound → one row per alternative is skipped: the alternatives share the rule's declarations through their own selectors where they are written out
    const lc = lastCompound(part); if (!lc || lc.c.bad || (!lc.c.tag && !lc.c.classes.length)) continue;
    rows.push({ rule: r, anc: lc.anc, c: lc.c, spec: spec(part) });
  }
  // a class is tappable when the source puts it on a control, or any rule on it says cursor: pointer
  const pointer = new Set<string>();
  for (const w of rows) if (!w.c.pseudoEl && w.rule.decls.some((d) => d.prop === 'cursor' && d.value === 'pointer')) for (const k of w.c.classes) pointer.add(k);
  const isTap = (c: Compound): boolean => TAP_TAGS.has(c.tag) && !(c.tag === 'a' && !c.classes.length) && !(c.tag === 'input' && !c.classes.length) ? true : c.classes.some((k) => tapClasses.has(k) || pointer.has(k));
  // the entries: each distinct (ancestors, compound) with a tappable last compound that has a rule of its own on a size
  const keyOf = (anc: string, c: Compound): string => `${anc ? anc + ' ' : ''}${c.tag}${c.classes.map((k) => '.' + k).join('')}`;
  const entries = new Map<string, { anc: string; c: Compound }>();
  for (const w of rows) if (!w.c.pseudoEl && isTap(w.c) && (w.c.classes.length || w.c.tag)) entries.set(keyOf(w.anc, w.c), { anc: w.anc, c: w.c });
  const applies = (w: Row, e: { anc: string; c: Compound }): boolean => {
    if (w.anc && w.anc !== e.anc) return false;
    if (w.c.tag && w.c.tag !== e.c.tag) return false;
    return w.c.classes.every((k) => e.c.classes.includes(k));
  };
  const controls: Control[] = [];
  for (const [key, e] of entries) {
    const own = rows.filter((w) => !w.c.pseudoEl && w.anc === e.anc && keyOf(w.anc, w.c) === key);
    const ownSize = own.some((w) => w.rule.decls.some((d) => SIZE_PROPS.test(d.prop)));
    const bare = !e.anc && e.c.classes.length <= 1;
    if (!ownSize && !bare) continue;
    const sizes = {} as Record<Device['id'], Size>;
    for (const d of DEVICES) {
      const vars = varsOf[d.id];
      const live = (w: Row): boolean => applies(w, e) && mediaOk(w.rule.ctx, d);
      const cas = rows.filter((w) => !w.c.pseudoEl && live(w)).sort((a, b) => layerRank(a.rule) - layerRank(b.rule) || cmpSpec(a.spec, b.spec) || a.rule.order - b.rule.order);
      const get = (...names: string[]): string | undefined => { let v: string | undefined; for (const w of cas) for (const dc of w.rule.decls) if (names.includes(dc.prop)) v = dc.value; return v; };
      const getAll = (): Map<string, string> => { const m = new Map<string, string>(); for (const w of cas) for (const dc of w.rule.decls) m.set(dc.prop, dc.value); return m; };
      const p = getAll();
      const box = p.get('box-sizing') === 'border-box';
      // font
      let fs = len(p.get('font-size'), vars) ?? 14, lh: number | null = null;
      const fshort = p.get('font');
      if (fshort) { const fm = /(\d+(?:\.\d+)?px|var\(--fs-\d+\))(?:\s*\/\s*([\d.]+(?:px)?))?/.exec(fshort); if (fm) { fs = len(fm[1], vars) ?? fs; if (fm[2]) lh = /px$/.test(fm[2]) ? px(fm[2]) : px(fm[2]) * fs; } }
      const lhv = p.get('line-height'); if (lhv) lh = /^[\d.]+$/.test(lhv) ? px(lhv) * fs : (len(lhv, vars) ?? lh);
      const line = lh ?? fs * 1.25;
      const pad = p.get('padding') ? sides(p.get('padding')!, vars) : null;
      const pt = len(p.get('padding-top'), vars) ?? pad?.[0] ?? 0, pb = len(p.get('padding-bottom'), vars) ?? pad?.[2] ?? 0;
      const bw = p.get('border') && !/^(0|none)\b/.test(p.get('border')!) || (p.get('border-width') && p.get('border-width') !== '0') ? 1 : 0;
      const hDecl = len(p.get('height'), vars), hMin = len(p.get('min-height'), vars);
      const wDecl = len(p.get('width'), vars), wMin = len(p.get('min-width'), vars);
      let h: number | null = hDecl ?? hMin, hEst = false;
      if (h != null && hDecl != null && hMin != null) h = Math.max(hDecl, hMin);
      if (h == null && !/^(svg|img)$/.test(e.c.tag) && ownSize) { h = Math.round((line + pt + pb + (box ? 0 : 0) + bw * 2) * 10) / 10; hEst = true; }
      if (h == null && e.c.tag === 'input' ) { h = null; }
      let w: number | null = wDecl ?? wMin; if (w != null && w <= 0) w = null;
      if (wDecl != null && wMin != null) w = Math.max(wDecl, wMin);
      // the invisible ring a coarse pointer gets: a ::before / ::after with negative inset
      let ringH: number | null = null, ringW: number | null = null;
      if (d.coarse) {
        const ring = rows.filter((x) => x.c.pseudoEl && live(x) && x.rule.decls.some((dc) => dc.prop === 'content')).sort((a, b) => layerRank(a.rule) - layerRank(b.rule) || cmpSpec(a.spec, b.spec) || a.rule.order - b.rule.order);
        let t = 0, r = 0, b = 0, l = 0, any = false;
        for (const x of ring) for (const dc of x.rule.decls) {
          if (dc.prop === 'inset') { const s = sides(dc.value, vars); if (s) { [t, r, b, l] = s; any = true; } }
          else if (dc.prop === 'top') { t = len(dc.value, vars) ?? t; any = true; } else if (dc.prop === 'bottom') { b = len(dc.value, vars) ?? b; any = true; }
          else if (dc.prop === 'left') { l = len(dc.value, vars) ?? l; any = true; } else if (dc.prop === 'right') { r = len(dc.value, vars) ?? r; any = true; }
        }
        if (any && (t < 0 || b < 0 || l < 0 || r < 0)) { if (h != null) ringH = h + Math.max(0, -t) + Math.max(0, -b); if (w != null) ringW = w + Math.max(0, -l) + Math.max(0, -r); }
      }
      void get;
      sizes[d.id] = { h, w, hEst, ringH, ringW };
    }
    const firstSize = own.find((w) => w.rule.decls.some((dc) => SIZE_PROPS.test(dc.prop))) ?? own[0];
    const file = firstSize?.rule.file ?? '';
    controls.push({ key, selector: key, file, area: areaOf(file), sizes });
  }
  controls.sort((a, b) => a.area.localeCompare(b.area) || a.selector.localeCompare(b.selector));
  return { controls, scanned: rules.length, tappable: tapClasses.size };
}

/** The shorter visible side of a control on a device: the height, or the width when a rule states a smaller one. */
export function shortSide(s: Size): number | null {
  const v = [s.h, s.w].filter((x): x is number => x != null && x > 0);
  return v.length ? Math.min(...v) : null;
}
export function under(c: Control, id: Device['id']): boolean {
  const s = shortSide(c.sizes[id]); return s != null && s < (id === 'mouse' ? MOUSE_MIN : TOUCH_MIN);
}

// ── the ratchet ─────────────────────────────────────────────────────────────
/** How far under its floor a control stands on each device it is under on (px, one decimal): 44 − short side on a phone or an iPad, 36 − short side on a mouse screen. A device it clears is absent. */
export type Shortfall = Partial<Record<Device['id'], number>>;
export function shortfallOf(c: Control): Shortfall {
  const out: Shortfall = {};
  for (const d of DEVICES) if (under(c, d.id)) out[d.id] = Math.round(((d.id === 'mouse' ? MOUSE_MIN : TOUCH_MIN) - shortSide(c.sizes[d.id])!) * 10) / 10;
  return out;
}
/** Every control that is under a floor on some device, by its key: the baseline's shape. */
export function offenders(controls: Control[]): Record<string, Shortfall> {
  const out: Record<string, Shortfall> = {};
  for (const c of controls) { const s = shortfallOf(c); if (Object.keys(s).length) out[c.key] = s; }
  return out;
}
/** What the baseline does not allow: a control that is not in it, and a shortfall that is larger than it states. Anything smaller or gone is fine (`stale` lists those so the baseline can be lowered). */
export function judgeTaps(now: Record<string, Shortfall>, baseline: Record<string, Shortfall>): { fresh: string[]; worse: string[]; stale: string[] } {
  const fresh: string[] = [], worse: string[] = [], stale: string[] = [];
  for (const [key, s] of Object.entries(now)) {
    const b = baseline[key];
    if (!b) { fresh.push(`${key}: ${JSON.stringify(s)}`); continue; }
    for (const [id, v] of Object.entries(s) as [Device['id'], number][]) if (b[id] == null || v > b[id]! + 0.05) worse.push(`${key} on ${id}: ${v} px short, the baseline allows ${b[id] ?? 'none'}`);
  }
  for (const [key, b] of Object.entries(baseline)) {
    const s = now[key];
    if (!s) { stale.push(key); continue; }
    if ((Object.entries(b) as [Device['id'], number][]).some(([id, v]) => s[id] == null || s[id]! < v - 0.05)) stale.push(key);
  }
  return { fresh, worse, stale };
}
/** The baseline lowered to what stands now: only entries still under, each device no larger than before (a new control or a larger shortfall is never written). */
export function lowered(now: Record<string, Shortfall>, baseline: Record<string, Shortfall>): Record<string, Shortfall> {
  const out: Record<string, Shortfall> = {};
  for (const key of Object.keys(baseline).sort()) {
    const s = now[key]; if (!s) continue;
    const e: Shortfall = {};
    for (const [id, v] of Object.entries(s) as [Device['id'], number][]) if (baseline[key]![id] != null) e[id] = Math.min(v, baseline[key]![id]!);
    if (Object.keys(e).length) out[key] = e;
  }
  return out;
}
