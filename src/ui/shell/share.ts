// Share links, (src/ui/share-flow.js): `#s=<code>` carries the patient, every setting (the sliders, drugs, shunts and treatments are all
// in `params`), the view and the selection, so "Copy link to this view" reopens the same scenario, not only the same patient. The code is deck/kit/share-link.js's,
// so a link made in either app opens in the other. What the 3D figure adds (the lobule or sinusoid view, the hand's turn, zoom and pan) rides in `x`, the bug packet's extras
// (share-state.ts cleanExtras): it is ignored, and the flat drawing's camera (`cam`, in its own units) is ignored here.
// ONE link everywhere: the page's own address and `#s=<code>`, in a talk too: there the code also names the talk and its slide (`talk`),
// so the address is never a second kind (`?script=&slide=&slideId=#s=`, which the app wrote until 9 Dec; it still opens).
// Nothing here touches the page: `ShareDeps` is what a link acts on, so tests/share-link.test.ts runs it with a fake app.
import { parseShare, cleanShare, encodeShare as encodeCode } from '../deck/kit/share-link.js';
import { PRESETS, deepMerge, defaultParams, sanitizeParamsReport } from '../../engine/hales/portal/scenario.js';
import { EDGES, NODES } from '../../engine/hales/portal/topology.js';
import { yoursRecord } from '../../engine/hales/portal/yours.js';
import { cleanExtras, type Cam } from './share-state.ts';
import { talkOfCode } from './deep-link.ts';
import { DEFAULT_LENS } from '../../scene/lenses/model.ts';
import { BLOOD_DEFAULT } from '../../scene/blood/options.ts';
import { FIGURE_DEFAULTS } from './store.ts';
import type { Sel } from '../action/selection.ts';
import type { ViewId } from './views.ts';
import type { Action } from '../action/action-label.ts';
import type { Trail } from '../timeline/model.ts';
import { historyOf } from '../histories/meta.ts';

/** What the app shows now, as far as a link carries it. `cam` is null while the camera is at the shot's own framing; `deck.slide` counts from 1. */
export interface ShareNow {
  preset: string; params: unknown; view: ViewId; sel: Sel | null; cam: Cam | null; deck: { id: string; slide: number; slideId?: string | null } | null;
  /** what the figure wears beyond the view: the lens (left out when it is the default), the label level and the figure's switches (chevrons, key chevrons, chips, collaterals, labels, zones, lymph, bile) */
  fig?: FigureExtras;
  /** the screen's size now: the hand's pan is in canvas px, so the link says what screen it was made on and the reader scales it */
  vp?: { w: number; h: number };
  /** a patient made from readings ("Yours"): its recipe, the lesion family and settings, so the link can name the patient without the readings (11 Dec 2026) */
  yours?: YoursRecipe | null;
  /** how the patient got here when settings alone cannot say it: a model patient's history, days gone by, actions (courseOf) */
  course?: Course;
}
/** How a link makes the patient again: the model patient (`h`), the day of their past it starts from (`b`), the settings the steps start from where a link set them (`o`),
 *  each change (`s`, a settings diff) or action (`a`) with its day, and the day now (`at`). */
export interface Course { h?: string; b?: [number, number]; o?: Record<string, unknown>; j?: CourseStep[]; at: number }
export interface CourseStep { d: number; s?: Record<string, unknown>; a?: Action }
/** A patient made from readings, as a link carries it: the lesion family and its settings. The patient is rebuilt from these, days and volume included, as Open as patient builds it. */
export interface YoursRecipe { f: string; p: Record<string, number>; steps?: unknown[] }
/** The part of a link that puts the figure's own choices back (N4). Cleaned by `cleanExtras`, applied by `ShareDeps.setFigure`. */
export interface FigureExtras {
  lens?: string;
  /** the way the lobule is drawn */
  unit?: string;
  labels?: string;
  figure?: Record<string, boolean>;
  /** the tool open on the screen (compare, layers, blood, lens) */
  sheet?: string;
}
/** A link's content after cleaning: only what the app can apply. */
export interface Shared {
  preset: string;
  /** the screen the camera was made on (see ShareNow.vp) */
  camFrom?: { w: number; h: number };
  missing?: string; fromYours?: boolean; yours?: YoursRecipe; course?: Course; params?: Record<string, unknown>; view?: ViewId; sel?: Sel; cam?: Cam; fig?: FigureExtras;
  /** the talk and slide the link was made in (slide from 0, as a deep link's): a link made in a talk opens the talk at that slide, with the settings the learner had */
  talk?: { id: string; slide: number; slideId?: string } }
export interface ShareDeps {
  /** Load a patient; false when the load failed or another patient was asked for meanwhile (then nothing of the link is applied). `isCurrent` is the link's own navigation ticket
   *  (patients/switching.ts): a load whose ticket has been overtaken does nothing. */
  loadPatient(id: string, o?: { isCurrent?: () => boolean }): Promise<boolean>;
  currentParams(): unknown;
  /** Save a link's patient made from readings on this device (its recipe only) and tell the engine; the patient's id, null when the model cannot make it, or false when the device's
   *  list of saved patients is full (nothing is saved, nothing of the link opens: 12 Dec 2026 outside review H1). */
  adoptYours?(y: YoursRecipe): Promise<string | null | false>;
  /** Put the link's settings on the loaded patient (settled, and not a change to undo). */
  setParams(params: unknown): void;
  /** The patient's changes count from these settings (the link set them). */
  startedAs?(params: unknown): void;
  /** Do a link's course again on the loaded patient (share-replay.ts); false when another patient was asked for meanwhile. */
  replay?(course: Course, isCurrent: () => boolean): Promise<boolean>;
  view(): ViewId;
  goToView(v: ViewId): void;
  select(sel: Sel): void;
  /** Put the hand's view back once the figure has landed (and the link's ticket is still the newest: an overtaken one never moves the camera). */
  setCamera(cam: Cam, from?: { w: number; h: number }, isCurrent?: () => boolean): void;
  say(text: string, tone?: 'info' | 'bad'): void;
  /** Put the lens, the label level and the figure's switches back (N4); absent in an app that has none. */
  setFigure?(fig: FigureExtras): void;
  /** Open the tool the link had open, after the view, the selection and the camera are in (a view's change closes sheets). */
  openSheet?(sheet: string): void;
}

/** src/ui/share-flow.js (its toasts; rewritten in the app's voice 22 Nov, tests/voice.test.ts) */
export const SHARE_WORDS = {
  copied: 'Link copied. It opens this exact scenario.',
  unread: 'This link didn’t open, so you’re on the healthy patient.',
  unreadOpen: 'This link didn’t open.',
  missing: (id: string) => `This link asks for a patient this version doesn’t have (“${id}”). Its settings are shown on the healthy patient.`,
  /** the device holds as many saved patients as it can (12): the link's patient is not saved over one of them */
  listFull: 'Saved patients are full, so this link didn’t open. Remove one in Patients, then open the link again.',
  fromYours: 'This link was made from someone’s own readings, which stay on their device. You’re seeing its settings on the healthy patient.',
  /** n settings the model held to their range; never their internal names ("tips.d"), which mean nothing on screen (4 Dec review E-14) */
  clamped: (n: number) => (n === 1 ? 'One setting in this link was out of range, so it’s been set to the nearest allowed value.'
    : `${n > 1 ? `${n} settings` : 'A few settings'} in this link were out of range, so they’ve been set to the nearest allowed value.`),
} as const;

const EDGE_IDS = new Set((EDGES as { id: string }[]).map((e) => e.id));
const NODE_IDS = new Set((NODES as { id: string }[]).map((n) => n.id));
const ORGAN = /^[a-z][a-z-]{0,23}$/;
/** A selection the figure can show: a vessel of the model, an organ by a plain name, a lobule part. */
function knownSel(s: unknown): Sel | undefined {
  const o = s as { type?: string; id?: unknown } | null;
  if (!o) return undefined;
  if (o.type === 'edge') return typeof o.id === 'string' && EDGE_IDS.has(o.id) ? { type: 'edge', id: o.id } : undefined;
  if (o.type === 'node') return typeof o.id === 'string' && NODE_IDS.has(o.id) ? { type: 'node', id: o.id } : undefined;
  // (the lobe, zone and lobule part a pick carries are part of what was selected: a link that dropped them reopened on the whole organ)
  const zone = (z: unknown): string | number | undefined => (typeof z === 'number' && Number.isFinite(z) ? z : typeof z === 'string' && /^[\w-]{1,16}$/.test(z) ? z : undefined);
  if (o.type === 'organ') {
    if (typeof o.id !== 'string' || !ORGAN.test(o.id)) return undefined;
    const r = o as { lobe?: unknown; zone?: unknown }, out: Sel = { type: 'organ', id: o.id };
    if (r.lobe === 'L' || r.lobe === 'R') out.lobe = r.lobe;
    const z = zone(r.zone); if (z !== undefined) out.zone = z;
    return out;
  }
  if (o.type === 'lobule') {
    const r = o as { part?: unknown; zone?: unknown }, out: Sel = { type: 'lobule' };
    if (typeof r.part === 'string' && /^[\w-]{1,24}$/.test(r.part)) out.part = r.part;
    if (typeof r.zone === 'number' && Number.isFinite(r.zone)) out.zone = r.zone;
    return out;
  }
  return undefined;
}

/** The payload of a link to the scenario now (encodeShare: v, preset, params, view; with the selection, and the 3D figure's own view and camera in `x`).
 *  In a talk it is the settings as they are now (the learner's slider changes ride along) and the talk with its slide,
 *  by number and by id, which wins where the talk still has it (4 Dec review E-13);
 *  the talk keeps the view, selection, camera and figure, which the slide frames itself. */
export function sharePayload(now: ShareNow): Record<string, unknown> {
  const p: Record<string, unknown> = { v: 1, preset: now.preset, params: now.params, view: now.view === 'circuit' ? 'circuit' : 'anatomic' };
  if (now.deck) {
    p.talk = { id: now.deck.id, slide: Math.max(1, Math.round(now.deck.slide)), ...(now.deck.slideId ? { slideId: now.deck.slideId } : {}) };
    return p;
  }
  if (now.sel) p.sel = now.sel;
  if (now.course) p.c = now.course;
  // (a patient made from readings: the recipe rides, so another device builds the same patient, not its settings on a healthy one)
  if (now.yours) p.y = { f: now.yours.f, p: now.yours.p, ...(now.yours.steps?.length ? { v: 1, steps: now.yours.steps } : {}) };
  const f = now.fig, vp = now.cam ? now.vp : undefined;
  const x = cleanExtras({
    view: now.view === 'lobule' || now.view === 'sinusoid' ? now.view : undefined, cam: now.cam ?? undefined, vw: vp?.w, vh: vp?.h,
    lens: f?.lens, unit: f?.unit, labels: f?.labels, figure: f?.figure, sheet: f?.sheet,
  });
  if (Object.keys(x).length) p.x = x;
  return p;
}

// ── the short form (9 Dec, Mohammad: "much shorter links if possible") ──
// A link names the patient's preset and only what differs from it: the settings that are not the preset's own, the figure choices that are not the app's own defaults. The reader lays them on the
// same preset's settings and the app's defaults, so the scenario that opens is the whole one, as the long form made it (a link made by the app replaces the patient's settings). The writer reads
// its own link back and keeps the long form for any state the short one does not give back exactly (a patient made on one device, a key the diff cannot express),
// so a short link is never a different patient.
// `{ v: 2, p: preset, d: { 'tips.on': true }, w: 'circuit', s: pick, t: [talk, slide, slide id], f: figure, x: view, camera, tool }`; a link of the long form (v 1) opens as before.
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const UNSAFE = new Set(['__proto__', 'constructor', 'prototype']);
/** The longest code a link may carry (12 Dec 2026 outside review, M7). Measured: the long form of a settings tree with every one of the model's 218 vessels
 *  occluded, narrowed and clotted, 20 custom shunts, every figure switch and a saved patient with eight steps is 29,456 characters, and the plain default tree
 *  is 1,315; the short form is a few hundred. Past this a code is not a link the app made. */
export const MAX_SHARE_CHARS = 40000;
/** The most settings a short code's diff names, the deepest a path may go, and what a path may not hold: the one rule the reader and the writer share. */
const DIFF_MAX = 400, DIFF_DEPTH = 8;
const diffPath = (path: string): string[] | null => { const keys = path.split('.'); return keys.length > DIFF_DEPTH || keys.some((k) => !k || UNSAFE.has(k)) ? null : keys; };
/** Whether a short code's diff is one the reader can lay on a preset as a whole: an object of at most DIFF_MAX settings, each at a path the rule accepts.
 *  Never trimmed: a diff with something it cannot place is not read. */
const diffOk = (d: unknown): boolean => d === undefined || (isObj(d) && Object.keys(d).length <= DIFF_MAX && Object.keys(d).every((k) => diffPath(k) !== null));
/** The keys a link's payload may carry (the long form's, the short code's, and the talk's); a payload with none of them is not a link. */
const LINK_KEYS = ['preset', 'params', 'view', 'sel', 'x', 'y', 'talk', 'p', 'd', 'w', 's', 't', 'f'];
/** The settings a preset opens with (null for a preset only this device has: a patient made from readings). */
function presetBase(id: string): Record<string, unknown> | null {
  const pr = (PRESETS as { id: string; group?: string; apply: (p: unknown) => unknown }[]).find((p) => p.id === id && p.group !== 'Yours');
  return pr ? (pr.apply(defaultParams()) as Record<string, unknown>) : null;
}
/** The figure as the app starts it: the lens, the lobule's unit, the label level and every switch. A link names only what differs; held to the owners by tests/share-short.test.ts. */
export const FIGURE_BASE: { lens: string; unit: string; labels: string; figure: Record<string, boolean> } = {
  lens: DEFAULT_LENS, unit: FIGURE_DEFAULTS.unit, labels: FIGURE_DEFAULTS.labelLevel,
  figure: {
    ...BLOOD_DEFAULT, zones: FIGURE_DEFAULTS.zones, lymph: FIGURE_DEFAULTS.lymph, bile: FIGURE_DEFAULTS.bile,
    trichrome: FIGURE_DEFAULTS.trichrome, reticulin: FIGURE_DEFAULTS.reticulin, hne: FIGURE_DEFAULTS.hne,
  },
};
export const canon = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));

/** What differs between two settings trees, as `{ 'path.to.setting': value }`. Where a setting was taken away (a stenosis undone) the whole group is named, so it comes back without it. */
export function paramsDiff(base: unknown, now: unknown, path = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (!isObj(base) || !isObj(now)) return out;
  for (const k of Object.keys(now)) {
    const p = path ? `${path}.${k}` : k, a = base[k], b = now[k];
    if (isObj(a) && isObj(b)) {
      if (Object.keys(a).some((x) => !Object.hasOwn(b, x))) out[p] = b; else paramsDiff(a, b, p, out);
    } else if (canon(a) !== canon(b)) out[p] = b;
  }
  return out;
}
/** The settings a diff makes on a base (a copy): each named setting set whole. Read from an address anyone can edit: no prototype keys, bounded depth and count. */
export function applyDiff<T = Record<string, unknown>>(base: T, diff: unknown): T {
  const out = structuredClone(base) as Record<string, unknown>;
  if (!isObj(diff)) return out as T;
  let n = 0;
  for (const [path, value] of Object.entries(diff)) {
    const keys = diffPath(path);
    if (++n > DIFF_MAX || !keys) continue;
    let o = out;
    for (const k of keys.slice(0, -1)) { if (!isObj(o[k]) || !Object.hasOwn(o, k)) o[k] = {}; o = o[k] as Record<string, unknown>; }
    o[keys[keys.length - 1]!] = structuredClone(value);
  }
  return out as T;
}

// ── the course: a history, days gone by, actions ──
const DAYS_MAX = 7300, STEPS_MAX = 60;
/** The actions a link may do again (a Valsalva is over in seconds, so it is not one). */
const REPLAYED = new Set(['infuse', 'hemorrhage', 'retain', 'band', 'paracentesis', 'rupture', 'stopBleed']);
function cleanAction(a: unknown): Action | null {
  if (!isObj(a) || typeof a.kind !== 'string' || !REPLAYED.has(a.kind)) return null;
  const out: Record<string, unknown> = { kind: a.kind };
  for (const k of ['fluid', 'mL', 'albumin', 'site', 'tear']) {
    const v = a[k];
    if (typeof v === 'boolean' || (typeof v === 'number' && Math.abs(v) <= 20000) || (typeof v === 'string' && /^[\w-]{1,16}$/.test(v))) out[k] = v;
  }
  return out as Action;
}
const dayOk = (d: unknown): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= DAYS_MAX;

/** The course of the patient on show, or undefined when the settings say it all (not a model patient, no day gone by, no action): that link stays as short as it was. */
export function courseOf(history: string | undefined, day: number, trail: Trail): Course | undefined {
  const j: CourseStep[] = [];
  let prev = trail.origin;
  trail.steps.forEach((st, i) => {
    if (st.act) { const a = cleanAction(st.act); if (a) j.push({ d: st.d, a }); return; }
    const next = trail.steps[i + 1];
    if (next && !next.act && next.d === st.d) return;   // (a later change the same day says it all)
    const s = paramsDiff(prev, st.set);
    prev = st.set;
    if (Object.keys(s).length) j.push({ d: st.d, s });
  });
  if (!history && !(day > 0) && !j.some((s) => s.a)) return undefined;
  const c: Course = { at: Math.min(DAYS_MAX, Math.max(0, Math.round(day))) };
  if (history) c.h = history;
  if (trail.back) c.b = trail.back;
  const o = paramsDiff(trail.loaded, trail.origin);
  if (Object.keys(o).length) c.o = o;
  if (j.length) c.j = j.slice(-STEPS_MAX);
  return c;
}
/** A link's course as the app can do it, or undefined: it came from an address anyone can edit. A model patient this build does not have drops the whole course. */
export function cleanCourse(raw: unknown): Course | undefined {
  if (!isObj(raw) || !dayOk(raw.at) || (raw.h !== undefined && !(typeof raw.h === 'string' && historyOf(raw.h)))) return undefined;
  const c: Course = { at: raw.at };
  if (typeof raw.h === 'string') c.h = raw.h;
  if (Array.isArray(raw.b) && dayOk(raw.b[0]) && dayOk(raw.b[1])) c.b = [raw.b[0], raw.b[1]];
  if (isObj(raw.o) && diffOk(raw.o)) c.o = raw.o;
  const j: CourseStep[] = [];
  for (const st of Array.isArray(raw.j) ? (raw.j as unknown[]).slice(0, STEPS_MAX) : []) {
    if (!isObj(st) || !dayOk(st.d)) continue;
    const a = cleanAction(st.a);
    if (a) j.push({ d: st.d, a }); else if (isObj(st.s) && diffOk(st.s)) j.push({ d: st.d, s: st.s });
  }
  if (j.length) c.j = j;
  return c;
}

/** The short code's payload, or null when the short form cannot give this state back exactly. */
export function shortPayload(now: ShareNow): Record<string, unknown> | null {
  const base = presetBase(now.preset);
  if (!base || !isObj(now.params)) return null;
  const d = paramsDiff(base, now.params);
  if (canon(applyDiff(base, d)) !== canon(JSON.parse(JSON.stringify(now.params)))) return null;
  const p: Record<string, unknown> = { v: 2, p: now.preset };
  if (Object.keys(d).length) p.d = d;
  if (now.view === 'circuit') p.w = 'circuit';
  if (now.deck) {
    p.t = [now.deck.id, Math.max(1, Math.round(now.deck.slide)), ...(now.deck.slideId ? [now.deck.slideId] : [])];
    return p;
  }
  if (now.sel) p.s = now.sel;
  if (now.course) p.c = now.course;
  if (now.fig) {
    const f: Record<string, unknown> = {}, fg: Record<string, boolean> = {};
    for (const k of ['lens', 'unit', 'labels'] as const) if (now.fig[k] !== undefined && now.fig[k] !== FIGURE_BASE[k]) f[k] = now.fig[k];
    for (const [k, on] of Object.entries(now.fig.figure ?? {})) if (on !== FIGURE_BASE.figure[k]) fg[k] = on;
    if (Object.keys(fg).length) f.figure = fg;
    p.f = f;   // (present, even when empty: the figure is the app's own, so a reader's own lens or unit never fills in)
  }
  const vp = now.cam ? now.vp : undefined;
  const x = cleanExtras({ view: now.view === 'lobule' || now.view === 'sinusoid' ? now.view : undefined, cam: now.cam ?? undefined, vw: vp?.w, vh: vp?.h, sheet: now.fig?.sheet });
  if (Object.keys(x).length) p.x = x;
  return p;
}
/** A short code's payload as the long form reads (v 1), so one reader opens both. A preset this build does not have opens as the long form's missing patient does. */
function expandShort(raw: Record<string, unknown>): Record<string, unknown> {
  const id = typeof raw.p === 'string' ? raw.p : '';
  const out: Record<string, unknown> = { v: 1, preset: id, params: applyDiff(presetBase(id) ?? defaultParams(), raw.d), view: raw.w === 'circuit' ? 'circuit' : 'anatomic' };
  if (raw.s) out.sel = raw.s;
  if (raw.c) out.c = raw.c;
  const x: Record<string, unknown> = isObj(raw.x) ? { ...raw.x } : {};
  if (isObj(raw.f)) {
    const f = raw.f, fg = isObj(f.figure) ? f.figure : {};
    x.lens = typeof f.lens === 'string' ? f.lens : FIGURE_BASE.lens;
    x.unit = typeof f.unit === 'string' ? f.unit : FIGURE_BASE.unit;
    x.labels = typeof f.labels === 'string' ? f.labels : FIGURE_BASE.labels;
    x.figure = { ...FIGURE_BASE.figure, ...fg };
  }
  if (Object.keys(x).length) out.x = x;
  const talk = talkOfCode(raw);
  if (talk) out.talk = { id: talk.id, slide: talk.slide + 1, slideId: talk.slideId };
  return out;
}

/** The address of the scenario now: the page's own path and `#s=`, the one form in a talk or out of it,
 *  the short code unless the long one is the one that gives the state back. `base` is the page's address without query or hash. */
export function shareUrl(now: ShareNow, base: string): string {
  const short = shortPayload(now);
  return `${base}#s=${encodeCode(short ?? sharePayload(now))}`;
}

/** Does this address carry a share link at all (readable or not)? */
export const hasShare = (hash: string): boolean => /#s=/.test(hash);

/** The link in an address, cleaned (readShare, through share-link.js: prototype keys dropped, a known patient, view and selection only), or null when there is none or it cannot be read. */
export function readShare(hash: string, presetIds: readonly string[]): Shared | null {
  const m = String(hash || '').match(/#s=([\w-]+)/);
  if (!m || m[1].length > MAX_SHARE_CHARS) return null;
  let raw = parseShare(m[1]) as Record<string, unknown> | null;
  // (an empty or meaningless payload is not a link: it used to open the healthy patient without a word, 12 Dec 2026 outside review M7)
  if (raw && !LINK_KEYS.some((k) => Object.hasOwn(raw as object, k))) return null;
  if (raw && raw.v === 2) raw = typeof raw.p === 'string' && raw.p && diffOk(raw.d) ? expandShort(raw) : null;
  const s = (cleanShare as (s: unknown, ids: string[] | null) => unknown)(raw, [...presetIds]) as (Omit<Shared, 'view' | 'sel' | 'cam'> & { view?: string; sel?: unknown }) | null;
  if (!s || !raw) return null;
  const out: Shared = { preset: s.preset };
  if (s.missing) out.missing = s.missing;
  if (s.fromYours) {
    // (a patient made from readings, on another device: the link's recipe, when it has one the model can rebuild, names the same patient there; without one its settings open on the healthy patient)
    // (steps ride in the recipe, version 1; a list the model cannot replay exactly is refused whole, and so is the recipe: yoursRecord gives null)
    const r = raw.y, v1 = isObj(r) && (r.v === 1 || r.steps == null);
    const y = isObj(r) ? yoursRecord(String(r.f), r.p, {}, 0, v1 ? r.steps : [{}]) as { id: string; f: string; p: Record<string, number>; steps?: unknown[] } | null : null;
    if (y) { out.preset = y.id; out.yours = { f: y.f, p: y.p, ...(y.steps ? { steps: y.steps } : {}) }; } else out.fromYours = true;
  }
  if (s.params) out.params = s.params;
  const x = cleanExtras(raw.x);
  if (s.view === 'circuit') out.view = 'circuit';
  else if (x.view === 'lobule' || x.view === 'sinusoid') out.view = x.view;
  else if (s.view === 'anatomic') out.view = 'anatomic';
  const sel = knownSel(s.sel);
  if (sel) out.sel = sel;
  const talk = talkOfCode(raw);
  if (talk) out.talk = talk;
  const course = talk ? undefined : cleanCourse(raw.c);
  if (course) out.course = course;
  if (x.cam) { out.cam = x.cam; if (x.vw && x.vh) out.camFrom = { w: x.vw, h: x.vh }; }
  const fig: FigureExtras = {};
  if (x.lens) fig.lens = x.lens;
  if (x.unit) fig.unit = x.unit;
  if (x.labels) fig.labels = x.labels;
  if (x.figure) fig.figure = x.figure;
  if (x.sheet) fig.sheet = x.sheet;
  if (Object.keys(fig).length) out.fig = fig;
  return out;
}

/** The settings a link puts on a patient. A link made by an app carries the WHOLE settings tree, so it is the scenario, not a patch: laid over the model's defaults, a vessel the learner
 *  un-narrowed, a shunt removed or a closure undone stays gone (laid over the patient's own settings, deepMerge can only add, so the preset's stenosis, occlusions and shunts came back).
 *  A partial link (a hand-written one, an older link) is still a patch on the patient it names. Checked by the model's own sanitizer. */
export function sharedParams(linked: unknown, current: unknown): { params: unknown; repairs: number; clamped: boolean } {
  const full = Object.keys(defaultParams() as object).every((k) => Object.hasOwn(linked as object, k));
  const merged = deepMerge(full ? defaultParams() : current, linked);
  const { params, repairs } = sanitizeParamsReport(merged) as { params: unknown; repairs: unknown[] };
  return { params, repairs: repairs.length, clamped: JSON.stringify(params) !== JSON.stringify(merged) };
}

/** Open a shared scenario (loadShared): the patient, then its settings (merged onto the patient's own and checked by the model's own sanitizer), the view, the selection and
 *  the camera. False when the patient did not load or was replaced meanwhile: then nothing of the link is applied. */
export async function loadShared(s: Shared, d: ShareDeps, isCurrent: () => boolean = () => true): Promise<boolean> {
  // (`isCurrent` is the ticket this link took when it was asked for, patients/switching.ts: a patient chosen or a link opened after it
  // makes every later step of this one a no-op, 12 Dec 2026 outside review H2)
  let adopted = s.preset;
  if (s.yours && d.adoptYours) {
    const id = await d.adoptYours(s.yours);
    if (!isCurrent()) return false;
    if (id === false) { d.say(SHARE_WORDS.listFull, 'bad'); return false; }   // (a full list: nothing saved, nothing opened)
    if (id) adopted = id;
    else { d.say(SHARE_WORDS.fromYours); s = { ...s, preset: 'healthy' }; adopted = 'healthy'; }   // (the model could not make it: its settings on the healthy patient, as before)
  }
  // (a model patient opens as themself, history and all, not as the preset they began from)
  if (!(await d.loadPatient((d.replay && s.course?.h) || adopted, { isCurrent })) || !isCurrent()) return false;
  const replayed = !!(s.course && d.replay);
  if (replayed && (!(await d.replay!(s.course!, isCurrent)) || !isCurrent())) return false;
  let clamped = false, repaired = 0;
  const missing = s.missing ? SHARE_WORDS.missing(s.missing) : '';
  if (s.fromYours) d.say(SHARE_WORDS.fromYours);
  if (s.params) {
    const r = sharedParams(s.params, d.currentParams());
    // (after a course the patient is mostly there already; setting it again would end what is under way)
    if (!replayed) { d.setParams(r.params); d.startedAs?.(r.params); }
    else if (canon(r.params) !== canon(d.currentParams())) d.setParams(r.params);
    repaired = r.repairs;
    clamped = r.clamped;   // (the view, selection and camera of the link still apply)
  }
  if (s.fig) d.setFigure?.(s.fig);
  if (s.view && s.view !== d.view()) d.goToView(s.view);
  if (s.sel) d.select(s.sel);
  if (s.cam) d.setCamera(s.cam, s.camFrom, isCurrent);
  if (s.fig?.sheet) d.openSheet?.(s.fig.sheet);
  if (clamped) d.say(missing || SHARE_WORDS.clamped(repaired));   // (a note that explains what the app chose to do is not a failure: the normal dot, never red)
  else if (missing) d.say(missing);
  return true;
}

// A talk link's saved settings go back on the slide the link was made on, and on no other (12 Dec 2026 outside review, H3). The settings wait for that slide to land (its camera still, its cards in);
// the learner may move on first. So the slide is named when the talk has opened it (the talk's own first position: the link's slide), the settings go on only if that slide is still the one on show
// when it lands, and they are dropped as soon as the learner leaves it, ends the talk or starts another. Pure (the page's probes are handed in), so a test walks it.
export interface EditsEnv {
  /** A talk is on show. */
  talkOn(): boolean;
  talkId(): string | null;
  /** The talk's stop list as it stands (a new array each time a talk sets its stops: how a start is told from the stops a talk left behind). */
  stops(): unknown;
  /** The slide on show, without its beat; empty while the talk has no stops yet. */
  slideKey(): string;
  /** The position on show has landed. */
  landed(): boolean;
  /** `fn` runs each time a position lands; the remover. */
  onLanded(fn: () => void): () => void;
  /** `fn` runs whenever the talk's position or stops change; the remover. */
  onChange(fn: () => void): () => void;
  after(fn: () => void, ms: number): unknown;
  cancel(h: unknown): void;
}
/** How long the settings wait for their slide before they are given up (a talk that never opens must not leave them waiting for some later one). */
export const EDITS_WAIT_MS = 30000;

/** Put `put` on the slide the talk opens on (the link's `wantTalk`, when it names one). Returns the canceller. `put` runs at most once. */
export function bindTalkEdits(env: EditsEnv, wantTalk: string | null, put: () => void): () => void {
  const stops0 = env.stops(), undo: (() => void)[] = [];
  let done = false, target = '';
  const finish = (): void => { if (done) return; done = true; for (const f of undo.splice(0)) f(); };
  const check = (): void => {
    if (done) return;
    if (!target) {
      // (the talk has not opened its slide yet: its first stops, from this start and not a talk before it, name the slide)
      if (!env.talkOn() || (wantTalk && env.talkId() !== wantTalk) || env.stops() === stops0) return;
      const k = env.slideKey();
      if (!k) return;
      target = k;
      if (env.landed()) { finish(); put(); return; }
      undo.push(env.onLanded(() => { if (done) return; const same = env.slideKey() === target && env.talkOn(); finish(); if (same) put(); }));
      return;
    }
    if (!env.talkOn() || env.slideKey() !== target) finish();   // (the learner moved on, or left, before the slide landed: these settings were for that slide)
  };
  undo.push(env.onChange(check));
  const t = env.after(finish, EDITS_WAIT_MS);
  undo.push(() => env.cancel(t));
  check();
  return finish;
}

// What a changed address means (the pasted-link watcher, share-wire.ts watchSharedAddress). Pure: the page's pieces are handed in, so a test walks it.
// Every change of the address is recorded as it happens, not only a link's: clear the address and paste the same link again, and it is a new link that opens again
// (12 Dec 2026 outside review, L1: the last address stayed on the first link and the second paste counted as nothing new).
export interface WatchHooks<S> {
  hash(): string;
  /** The link in an address, or null when it cannot be read. */
  read(hash: string): S | null;
  hasShare(hash: string): boolean;
  talkOn(): boolean;
  isTalk(s: S): boolean;
  /** The address left a link: what it still had pending is dropped. */
  left(): void;
  unread(): void;
  open(s: S): void;
  openTalk(s: S, hash: string): void;
}
export function addressWatcher<S>(h: WatchHooks<S>): () => void {
  let last = h.hash();
  return () => {
    const hash = h.hash();
    if (hash === last) return;
    last = hash;
    if (!h.hasShare(hash)) { h.left(); return; }
    const s = h.read(hash);
    if (!s) { h.unread(); return; }
    if (h.talkOn()) return;   // (a talk is running: the link waits for the next load, the talk is not thrown away)
    if (h.isTalk(s)) h.openTalk(s, hash); else h.open(s);
  };
}
