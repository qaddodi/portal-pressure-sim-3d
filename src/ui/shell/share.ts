// Share links, as the 2D app makes and reads them (src/ui/share-flow.js): `#s=<code>` carries the patient, every setting (the sliders, drugs, shunts and treatments are all
// in `params`), the view and the selection, so "Copy link to this view" reopens the same scenario, not only the same patient. The code is the 2D app's own (deck/from2d/share-link.js),
// so a link made in either app opens in the other. What the 3D figure adds (the lobule or sinusoid view, the hand's turn, zoom and pan) rides in `x`, the bug packet's extras
// (debug/packet/state.ts cleanExtras): the 2D app ignores it, and the 2D camera (`cam`, in the 2D drawing's own units) is ignored here.
// ONE link everywhere: the page's own address and `#s=<code>`, in a talk too: there the code also names the talk and its slide (`talk`, which the 2D app ignores),
// so the address is never a second kind (`?script=&slide=&slideId=#s=`, which the app wrote until 9 Dec; it still opens).
// Nothing here touches the page: `ShareDeps` is what a link acts on, so tests/share-link.test.ts runs it with a fake app.
import { parseShare, cleanShare, encodeShare as encodeCode } from '../deck/from2d/share-link.js';
import { deepMerge, defaultParams, sanitizeParamsReport } from '../../engine/hales/portal/scenario.js';
import { EDGES, NODES } from '../../engine/hales/portal/topology.js';
import { cleanExtras, type Cam } from '../debug/packet/state.ts';
import { cleanTalk } from './deep-link.ts';
import type { Sel } from '../action/selection.ts';
import type { ViewId } from './views.ts';

/** What the app shows now, as far as a link carries it. `cam` is null while the camera is at the shot's own framing; `deck.slide` counts from 1. */
export interface ShareNow {
  preset: string; params: unknown; view: ViewId; sel: Sel | null; cam: Cam | null; deck: { id: string; slide: number; slideId?: string | null } | null;
  /** what the figure wears beyond the view: the lens (left out when it is the default), the label level and the figure's switches (chevrons, key chevrons, chips, collaterals, labels, zones, lymph, bile) */
  fig?: FigureExtras;
  /** the screen's size now: the hand's pan is in canvas px, so the link says what screen it was made on and the reader scales it */
  vp?: { w: number; h: number };
}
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
  missing?: string; fromYours?: boolean; params?: Record<string, unknown>; view?: ViewId; sel?: Sel; cam?: Cam; fig?: FigureExtras;
  /** the talk and slide the link was made in (slide from 0, as a deep link's): a link made in a talk opens the talk at that slide, with the settings the learner had */
  talk?: { id: string; slide: number; slideId?: string } }
export interface ShareDeps {
  /** Load a patient; false when the load failed or another patient was asked for meanwhile (then nothing of the link is applied). */
  loadPatient(id: string): Promise<boolean>;
  currentParams(): unknown;
  /** Put the link's settings on the loaded patient (settled, and not a change to undo). */
  setParams(params: unknown): void;
  view(): ViewId;
  goToView(v: ViewId): void;
  select(sel: Sel): void;
  /** Put the hand's view back once the figure has landed. */
  setCamera(cam: Cam, from?: { w: number; h: number }): void;
  say(text: string, tone?: 'info' | 'bad'): void;
  /** Put the lens, the label level and the figure's switches back (N4); absent in an app that has none. */
  setFigure?(fig: FigureExtras): void;
  /** Open the tool the link had open, after the view, the selection and the camera are in (a view's change closes sheets). */
  openSheet?(sheet: string): void;
}

/** 2D: src/ui/share-flow.js (its toasts; rewritten in the app's voice 22 Nov, tests/voice.test.ts) */
export const SHARE_WORDS = {
  copied: 'Link copied. It opens this exact scenario.',
  unread: 'This link didn’t open, so you’re on the healthy patient.',
  unreadOpen: 'This link didn’t open.',
  missing: (id: string) => `This link asks for a patient this version doesn’t have (“${id}”). Its settings are shown on the healthy patient.`,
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

/** The payload of a link to the scenario now (2D encodeShare: v, preset, params, view; with the selection, and the 3D figure's own view and camera in `x`).
 *  In a talk it is the settings as they are now (the learner's slider changes ride along) and the talk with its slide,
 *  by number as 2D links are and by id, which wins where the talk still has it (4 Dec review E-13);
 *  the talk keeps the view, selection, camera and figure, which the slide frames itself. */
export function sharePayload(now: ShareNow): Record<string, unknown> {
  const p: Record<string, unknown> = { v: 1, preset: now.preset, params: now.params, view: now.view === 'circuit' ? 'circuit' : 'anatomic' };
  if (now.deck) {
    p.talk = { id: now.deck.id, slide: Math.max(1, Math.round(now.deck.slide)), ...(now.deck.slideId ? { slideId: now.deck.slideId } : {}) };
    return p;
  }
  if (now.sel) p.sel = now.sel;
  const f = now.fig, vp = now.cam ? now.vp : undefined;
  const x = cleanExtras({
    view: now.view === 'lobule' || now.view === 'sinusoid' ? now.view : undefined, cam: now.cam ?? undefined, vw: vp?.w, vh: vp?.h,
    lens: f?.lens, unit: f?.unit, labels: f?.labels, figure: f?.figure, sheet: f?.sheet,
  });
  if (Object.keys(x).length) p.x = x;
  return p;
}

/** The address of the scenario now: the page's own path and `#s=`, the one form in a talk or out of it. `base` is the page's address without query or hash. */
export function shareUrl(now: ShareNow, base: string): string {
  return `${base}#s=${encodeCode(sharePayload(now))}`;
}

/** Does this address carry a share link at all (readable or not)? */
export const hasShare = (hash: string): boolean => /#s=/.test(hash);

/** The link in an address, cleaned (2D readShare, through share-link.js: prototype keys dropped, a known patient, view and selection only), or null when there is none or it cannot be read. */
export function readShare(hash: string, presetIds: readonly string[]): Shared | null {
  const m = String(hash || '').match(/#s=([\w-]+)/);
  if (!m) return null;
  const raw = parseShare(m[1]) as Record<string, unknown> | null;
  const s = (cleanShare as (s: unknown, ids: string[] | null) => unknown)(raw, [...presetIds]) as (Omit<Shared, 'view' | 'sel' | 'cam'> & { view?: string; sel?: unknown }) | null;
  if (!s || !raw) return null;
  const out: Shared = { preset: s.preset };
  if (s.missing) out.missing = s.missing;
  if (s.fromYours) out.fromYours = true;
  if (s.params) out.params = s.params;
  const x = cleanExtras(raw.x);
  if (s.view === 'circuit') out.view = 'circuit';
  else if (x.view === 'lobule' || x.view === 'sinusoid') out.view = x.view;
  else if (s.view === 'anatomic') out.view = 'anatomic';
  const sel = knownSel(s.sel);
  if (sel) out.sel = sel;
  const talk = cleanTalk(raw.talk);
  if (talk) out.talk = talk;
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
 *  A partial link (a hand-written one, an older 2D link) is still a patch on the patient it names. Checked by the model's own sanitizer. */
export function sharedParams(linked: unknown, current: unknown): { params: unknown; repairs: number; clamped: boolean } {
  const full = Object.keys(defaultParams() as object).every((k) => Object.hasOwn(linked as object, k));
  const merged = deepMerge(full ? defaultParams() : current, linked);
  const { params, repairs } = sanitizeParamsReport(merged) as { params: unknown; repairs: unknown[] };
  return { params, repairs: repairs.length, clamped: JSON.stringify(params) !== JSON.stringify(merged) };
}

/** Open a shared scenario (2D loadShared): the patient, then its settings (merged onto the patient's own and checked by the model's own sanitizer), the view, the selection and
 *  the camera. False when the patient did not load or was replaced meanwhile: then nothing of the link is applied. */
export async function loadShared(s: Shared, d: ShareDeps): Promise<boolean> {
  if (!(await d.loadPatient(s.preset))) return false;
  let clamped = false, repaired = 0;
  const missing = s.missing ? SHARE_WORDS.missing(s.missing) : '';
  if (s.fromYours) d.say(SHARE_WORDS.fromYours);
  if (s.params) {
    const r = sharedParams(s.params, d.currentParams());
    d.setParams(r.params);
    repaired = r.repairs;
    clamped = r.clamped;   // (the view, selection and camera of the link still apply)
  }
  if (s.fig) d.setFigure?.(s.fig);
  if (s.view && s.view !== d.view()) d.goToView(s.view);
  if (s.sel) d.select(s.sel);
  if (s.cam) d.setCamera(s.cam, s.camFrom);
  if (s.fig?.sheet) d.openSheet?.(s.fig.sheet);
  if (clamped) d.say(missing || SHARE_WORDS.clamped(repaired));   // (a note that explains what the app chose to do is not a failure: the normal dot, never red)
  else if (missing) d.say(missing);
  return true;
}
