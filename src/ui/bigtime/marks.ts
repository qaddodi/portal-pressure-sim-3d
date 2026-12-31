// What the timeline chart marks along the days, worked out from History's entries (timeline/model.ts): a line for every event the model raised and every change that is a
// procedure (TIPS 8 mm, Paracentesis), and a bar for every medicine from the day it was started to the day it was stopped. Pure: entries in, marks out.
export type Tone = 'change' | 'ok' | 'caution' | 'danger' | 'info';
/** `at` is the entry's moment in stay days (timeline/model.ts Entry.at); without it, its day */
export interface EntryIn {
  id: number; kind: 'start' | 'change' | 'jump' | 'event'; label: string; day: number; at?: number;
  sev?: string; keys?: readonly string[]; action?: boolean; detail?: string; params?: unknown;
  /** an event's id in the model (engine events.js: CSPH, BLEED_RISK, HEPATOFUGAL_PV ...) */
  evId?: string;
}
/** `day` is the disease day (for words); `at` is where the line stands on the chart's axis, in stay days */
/** which of What to graph's groups a change line is shown and hidden with (owner's pick B, 10 Dec): a procedure the learner did, or a change to the disease or the patient */
export type MarkGroup = 'proc' | 'disease';
export interface MarkLine { id: number; day: number; at: number; label: string; tone: Tone; kind: 'change' | 'event'; detail?: string; code?: string; group?: MarkGroup }
/** a medicine's stretch on the chart's axis, in stay days: from the moment it was started to the moment it was stopped (null: still on) */
export interface Span { from: number; to: number | null }
export interface MedBar { key: string; name: string; spans: Span[] }
export interface Marks { lines: MarkLine[]; meds: MedBar[] }

/** a procedure's key in the changes list (action/changes.ts): a shunt or stent, a balloon tube, a splenic procedure, a vessel occluded by BRTO or coils, a custom shunt.
 *  Every other change (cirrhosis, fibrosis, a narrowing, a thrombus, serum albumin, tones, a meal, pregnancy, the heart) is a change to the disease or the patient. */
const PROC_KEYS = new Set(['tips', 'dips', 'portocaval', 'dsrs', 'mesocaval', 'rex', 'balloonGas', 'balloonEso', 'splenicRx', 'graft']);
export const isProcKey = (key: string): boolean => PROC_KEYS.has(key) || key.startsWith('occ:') || key.startsWith('cs:');
/** the engine actions that are not procedures, by their History label (action/action-label.ts words them; tests/chart-mark-groups.test.ts holds the two equal):
 *  a varix ruptured by hand, a hemorrhage, a Valsalva, bleeding stopped. Band, paracentesis and the infusions are procedures. */
export const isDiseaseAction = (label: string): boolean => label === 'Varix ruptured (manual)' || /^Hemorrhage \d/.test(label) || label === 'Valsalva' || label === 'Bleeding stopped';
/** a medicine's key in the changes list (action/changes.ts: `drug:<name>`, `diuretics`, `anticoag`) */
export const isMed = (key: string): boolean => key.startsWith('drug:') || key === 'diuretics' || key === 'anticoag';
const toneOf = (sev: string | undefined): Tone => (sev === 'ok' ? 'ok' : sev === 'caution' ? 'caution' : sev === 'danger' || sev === 'critical' ? 'danger' : 'info');

/** The marks' view of one History entry (the page's entries and a baked history's alike): every surface that marks the chart goes through here, so none places by the day alone. */
export const entryInOf = (e: EntryIn & { at: number; snap?: { params: unknown } }): EntryIn => ({
  id: e.id, kind: e.kind, label: e.label, day: e.day, at: e.at, ...(e.evId ? { evId: e.evId } : {}),
  ...(e.sev ? { sev: e.sev } : {}), ...(e.keys ? { keys: e.keys } : {}), ...(e.action ? { action: true } : {}), ...(e.detail ? { detail: e.detail } : {}),
  ...(e.snap ? { params: e.snap.params } : e.params != null ? { params: e.params } : {}),
});

export function marksOf(entries: readonly EntryIn[], labelsOf: (params: unknown) => Map<string, string>): Marks {
  const lines: MarkLine[] = [];
  const bars = new Map<string, MedBar>(), open = new Map<string, Span>();
  let prev = new Set<string>();
  for (const e of entries) {
    if (e.kind === 'event') {
      lines.push({ id: e.id, day: e.day, at: e.at ?? e.day, label: e.label, tone: toneOf(e.sev), kind: 'event', ...(e.detail ? { detail: e.detail } : {}), ...(e.evId ? { code: e.evId } : {}) });
      continue;
    }
    if (e.kind === 'jump') continue;
    const labels = e.params != null ? labelsOf(e.params) : null;
    let medSetChanged = false;
    if (labels) {
      const now = new Set([...labels.keys()].filter(isMed));
      for (const k of now) if (!prev.has(k)) {
        medSetChanged = true;
        let b = bars.get(k); if (!b) { b = { key: k, name: labels.get(k)!, spans: [] }; bars.set(k, b); }
        const s: Span = { from: e.at ?? e.day, to: null }; b.spans.push(s); open.set(k, s);
      }
      for (const k of prev) if (!now.has(k)) { medSetChanged = true; const s = open.get(k); if (s) { s.to = e.at ?? e.day; open.delete(k); } }
      prev = now;
    }
    if (e.kind !== 'change') continue;
    // a change is a line unless it only started or stopped a medicine (the bar is its mark)
    const keys = e.keys ?? [], other = keys.filter((k) => !isMed(k));
    if (!e.action && !other.length && (keys.length || medSetChanged)) continue;
    const named = labels && other.length ? other.map((k) => labels.get(k)).filter((x): x is string => !!x).join(' · ') : '';
    const group: MarkGroup = e.action ? (isDiseaseAction(e.label) ? 'disease' : 'proc') : other.some(isProcKey) ? 'proc' : 'disease';
    lines.push({ id: e.id, day: e.day, at: e.at ?? e.day, label: named || e.label, tone: 'change', kind: 'change', group, ...(e.detail ? { detail: e.detail } : {}) });
  }
  return { lines, meds: [...bars.values()] };
}


/**
 * What followed what (the Chart rethink, direction A, 2 Dec 2026): one change sets off the model's events within seconds (Cirrhosis 100% raised eight in 27 s), and each was drawn
 * and listed as a headline of its own. A cause is a change, or an event nothing caused within `FOLLOW_S` before it; the events the model raises within `FOLLOW_S` after a cause
 * are what followed it. The Chart labels the cause once and marks what followed; the Story leads with the cause and lists what followed by its seconds.
 */
export const FOLLOW_S = 180;
export interface Cause { head: MarkLine; follows: MarkLine[] }
export function causesOf(lines: readonly MarkLine[]): Cause[] {
  const out: Cause[] = [];
  for (const l of [...lines].sort((a, b) => a.at - b.at || a.id - b.id)) {
    const last = out[out.length - 1];
    if (l.kind === 'event' && last && l.at - last.head.at <= FOLLOW_S / 86400 + 1e-12) { last.follows.push(l); continue; }
    out.push({ head: l, follows: [] });
  }
  return out;
}
/** an event that is a drawn line crossing a drawn cut-off: it is a dot on that line at its moment, never a second mark (the lane's measure id) */
export const ON_LINE: Readonly<Record<string, string>> = { CSPH: 'hvpg', BLEED_RISK: 'hvpg', VARIX_LARGE: 'vx', HIGH_SHUNT: 'shunt' };
