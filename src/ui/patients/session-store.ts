// The session kept across a reload (review F-25, REL-11): what a person had on the screen when the page went away, written to this tab's sessionStorage (gone when the tab closes, so a
// new tab or a new visit starts fresh, as it always did) and read on the next load of the same tab. The patient and the model's own moment, History, the days the chart draws, the view,
// and the place in a talk. Pure: the stores reach it through patients/session-wire.ts, so a test drives it in Node.
import type { Params } from '../../shared/params-type.ts';
import type { Entry, Start, Snap } from '../timeline/model.ts';
import type { DayPoint } from '../tests/feed.ts';

export const SESSION_KEY = 'pps3d.session';
const VERSION = 1;
/** The room a record may take (characters, the unit sessionStorage counts in; Safari's whole allowance is about 5 million). History goes first when it is over, then the days. */
export const BUDGET = { entries: 1_200_000, days: 250_000, total: 2_400_000 } as const;

export interface SavedFree {
  presetId: string | null; patientId: string; label: string;
  snap: Snap;
  view: string;
  timeline: { entries: Entry[]; cursor: number; baseline: unknown; start?: Start; trimmed: boolean };
  /** the patient's own settings, which the learner's changes are counted from */
  base: { id: string; params: Params } | null;
  days: DayPoint[];
}
/** `talk.slide` is the stop it was on; `slideId` names that slide, and wins where the talk still has it (4 Dec review E-13). */
export interface SavedSession { v: 1; free: SavedFree | null; talk: { id: string; slide: number; slideId?: string } | null }

const size = (v: unknown): number => JSON.stringify(v).length;

/** History for storage: no pinned frames (Compare's moments are rebuilt by going to an entry), the start and the newest entries that fit;
 *  the cursor follows its entry, or goes live when that was let go. */
export function slimTimeline(t: SavedFree['timeline'], budget: number = BUDGET.entries): SavedFree['timeline'] {
  const bare = (e: Entry): Entry => { const { frame: _frame, ...rest } = e; return rest; };
  const all = t.entries.map(bare);
  if (!all.length) return { entries: [], cursor: -1, baseline: t.baseline, ...(t.start ? { start: t.start } : {}), trimmed: t.trimmed };
  let left = budget - size(all[0]);
  const keep: Entry[] = [];
  for (let i = all.length - 1; i >= 1; i--) {
    const n = size(all[i]) + 1;
    if (left - n < 0) break;
    left -= n; keep.push(all[i]!);
  }
  keep.reverse();
  const entries = [all[0]!, ...keep];
  const cursorId = t.cursor >= 0 ? t.entries[t.cursor]?.id : undefined;
  const at = cursorId == null ? -1 : entries.findIndex((e) => e.id === cursorId);
  return { entries, cursor: at, baseline: t.baseline, ...(t.start ? { start: t.start } : {}), trimmed: t.trimmed || entries.length < all.length };
}

/** The record as text, within the room: a record over its allowance drops History's entries but the newest few, then the days. */
export function encodeSession(s: SavedSession): string {
  let rec: SavedSession = s;
  if (rec.free) {
    let free = { ...rec.free, timeline: slimTimeline(rec.free.timeline), days: size(rec.free.days) > BUDGET.days ? [] : rec.free.days };
    rec = { ...rec, free };
    if (size(rec) > BUDGET.total) { free = { ...free, timeline: slimTimeline(free.timeline, 0), days: [] }; rec = { ...rec, free }; }
  }
  return JSON.stringify(rec);
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isSnap = (v: unknown): v is Snap => isObj(v) && Number.isFinite(v.t) && Number.isFinite(v.day) && isObj(v.params) && Array.isArray(v.V) && Array.isArray(v.P);

/** A record read back, or null when there is none or it cannot be trusted (another version, a torn write, a moment the model cannot take). A bad part is left out, never the whole. */
export function decodeSession(text: string | null): SavedSession | null {
  if (!text) return null;
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!isObj(raw) || raw.v !== VERSION) return null;
  let talk: SavedSession['talk'] = null;
  const t = raw.talk;
  if (isObj(t) && typeof t.id === 'string' && t.id && Number.isInteger(t.slide) && (t.slide as number) >= 0) {
    talk = typeof t.slideId === 'string' && t.slideId ? { id: t.id, slide: t.slide as number, slideId: t.slideId } : { id: t.id, slide: t.slide as number };
  }
  let free: SavedFree | null = null;
  const f = raw.free;
  if (isObj(f) && isSnap(f.snap) && typeof f.patientId === 'string') {
    const tl = isObj(f.timeline) && Array.isArray(f.timeline.entries) ? f.timeline : null;
    const entries = (tl?.entries as Entry[] | undefined)?.filter((e) => isObj(e) && Number.isInteger(e.id) && typeof e.label === 'string' && Number.isFinite(e.t) && Number.isFinite(e.day)) ?? [];
    const cursor = tl && Number.isInteger(tl.cursor) && (tl.cursor as number) < entries.length ? (tl.cursor as number) : -1;
    const base = isObj(f.base) && typeof f.base.id === 'string' && 'params' in f.base ? { id: f.base.id, params: f.base.params as Params } : null;
    free = {
      presetId: typeof f.presetId === 'string' ? f.presetId : null, patientId: f.patientId, label: typeof f.label === 'string' ? f.label : '',
      snap: f.snap, view: typeof f.view === 'string' ? f.view : 'anatomic',
      timeline: { entries, cursor, baseline: tl?.baseline ?? f.snap.params, ...(isObj(tl?.start) ? { start: { loaded: tl.start.loaded, origin: tl.start.origin } } : {}), trimmed: !!tl?.trimmed },
      base, days: Array.isArray(f.days) ? (f.days as DayPoint[]).filter((d) => isObj(d) && Number.isFinite(d.day) && isObj(d.v)) : [],
    };
  }
  return free || talk ? { v: 1, free, talk } : null;
}

/** Is this load one that brings the tab's last session back: a reload, a return to the page, or a tab the browser discarded and reopened; never a fresh visit to the address
 *  (the type is "navigate"). Where the browser does not say the type, the record is used when the tab has one: sessionStorage is this tab's own, so a new tab has none. */
export function restoreWanted(navType: string | undefined): boolean { return navType !== 'navigate' && navType !== 'prerender'; }

/** Is there anything in a kept free-play session that a fresh page would not have: another patient than the one the app starts on, a change, a jump or an event,
 *  days gone by, or another view. A page nobody touched is not "restored" (no jump of the figure, no note). */
export const worthRestoring = (f: SavedFree, startPreset: string): boolean =>
  (f.presetId ?? startPreset) !== startPreset || f.timeline.entries.some((e) => e.kind !== 'start') || f.snap.day > 0 || f.view !== 'anatomic';
