// Plays a course (courses.ts) on the real engine, day by day, the way the page would have recorded it: the same SampleFeed notes each day (so the days list is the page's own, steps and
// all), the same Treat words label each change (activeInterventions, removedLabel), the same words name each action (actionLabel). Node only (the generator and its test); the page
// never imports it: the page loads what this made (baked/*.generated.ts).
import { Engine } from '../../engine/hales/portal/engine.js';
import { computeMetrics } from '../../engine/hales/portal/metrics.js';
import { detectEvents } from '../../engine/hales/portal/events.js';
import { deepMerge, PRESETS, sanitizeParams } from '../../engine/hales/portal/scenario.js';
import { SampleFeed } from '../tests/feed.ts';
import { activeInterventions } from '../action/changes.ts';
import type { Params } from '../action/params.ts';
import { actionLabel } from '../action/action-label.ts';
import { removedLabel } from '../timeline/removed-label.ts';
import { storyOf } from './courses.ts';
import { isKeyEntry } from '../timeline/story.ts';
import { stateOf, lengthWords } from './state-words.ts';
import type { Baked, Course, DaySample, EntryOut, HistoryMeta, Now, Snap, Step, Tone } from './types.ts';

/** The same event again within this many days is one line (the page's own rule is 30 seconds of page time, which is days of model time here; a critical one always counts). */
const REPEAT_DAYS = 60;
/** A patient who comes with a disease already settled (a preset with days behind it) has no news in its first days: what the model raises then is the detectors finding the state, not an event. */
const SETTLING_DAYS = 3;
/** The model's own minute after a rupture, stepped (the bleed's hemodynamics are time, not days). */
const BLEED_SECONDS = 60;
/** What only an endoscopy sees: the engine's events named for the varix's own look (events.js), known on the day of a scope (Step.scope, a band), for every course. */
export const ENDOSCOPIC = ['VARIX_LARGE', 'RED_WALE'] as const;
/** The most days a bleed may run on after its rupture before the course must have ended it (a band, or a step with stopsBleed). No act of the model's own ends one for good: a course that
 *  never ended it left the stomach full of blood for the rest of the case. */
export const BLEED_END_DAYS = 3;
const TREATMENTS = (k: string): boolean => k.startsWith('drug:') || k === 'diuretics' || k === 'anticoag';

const nest = (key: string, v: number): Record<string, unknown> => key.split('.').reduceRight<unknown>((acc, k) => ({ [k]: acc }), v) as Record<string, unknown>;
const labelsOf = (p: Params): Map<string, string> => new Map(activeInterventions(p).map((c) => [c.key, c.label]));
const round = (v: number, d = 3): number => +v.toFixed(d);
// (the albumin is never something a course does: the engine tracks it live since its volume layer, so its level drifts and its 'set' flag flips under any step. It was a line in the PVT and
// pregnancy courses ("Albumin 4.0 g/dL · Anticoagulation"); every course now leaves it out of the change lines, whether or not it lists it)
const ALWAYS_QUIET = ['albumin'] as const;
const isQuiet = (quiet: readonly string[], key: string): boolean => [...ALWAYS_QUIET, ...quiet].some((q) => key === q || key.startsWith(q));

/** the metrics the course reads (the engine's record, loosely) */
interface M { hvpg: number; ppg: number; pv?: number; ascites: { volume: number }; shuntFraction: number }
/** The engine as the course drives it (the engine is JavaScript: its typed host protocol lives in the worker, and the course calls the same methods the worker's actions do). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Eng = any;

/** The patient a course starts with: its engine preset, or (when the course has its own `start`) that preset with the course's patch on it and, if it says so, its own years of disease. */
export function startPreset(c: Course): { id: string; days?: number; apply: (p: Params) => Params } {
  const base = (PRESETS as { id: string; days?: number; apply: (p: Params) => Params }[]).find((p) => p.id === c.preset);
  if (!base) throw new Error(`${c.id}: no engine preset "${c.preset}"`);
  if (!c.start) return base;
  const patch = c.start.patch as Record<string, unknown>;
  // (the preset's `now`, what it is on at its own day, goes on after its years (engine.js): a course's patch wins over it too, or a course that starts its patient
  //  off a treatment the preset now carries (hist-bcs's anticoagulation, hales-engine #34) would find it back on, and its step would change nothing)
  const was = (base as { now?: Record<string, unknown> }).now;
  const now = was ? Object.fromEntries(Object.entries(was).filter(([k]) => !(k in patch))) : undefined;
  return { ...base, id: c.id, days: c.start.days ?? base.days, apply: (p) => sanitizeParams(deepMerge(base.apply(p), patch)), ...(was ? { now } : {}) };
}

/** `onDay` (tests): called with the engine and its metrics at the end of each day, after the day's events were raised (the state the stop on that day keeps). */
export function playCourse(c: Course, onDay?: (e: Eng, m: unknown, day: number) => void): Baked {
  const e = new Engine() as Eng;
  const pre = startPreset(c);
  e.loadPreset(c.preset, { preset: pre });
  if (c.init) { e.setParams(deepMerge(e.params, c.init)); e.settle(); }
  // (a ramp that begins on Day 0 says where the patient starts: it is part of the patient as they came, settled before Day 0 is recorded. Set on Day 0's first
  // instant instead, the day record read the preset (HVPG 6.3, the bleed course) and the moment kept that day the ramp's start (6.5): 7 Dec 2026)
  const day0 = (c.ramps ?? []).filter((r) => r.from === 0);
  if (day0.length) { for (const r of day0) e.setParams(deepMerge(e.params, nest(r.key, r.a))); e.settle(); }
  const settled = (pre.days ?? 0) > 0;
  const feed = new SampleFeed(), entries: EntryOut[] = [];
  const lastEv = new Map<string, number>();
  /** the endoscopic events raised since the last scope, held for the next */
  const unseen = new Map<string, { title: string; detail?: string | null; severity: string }>();
  const moments = new Map<number, Snap>();
  let baseline = labelsOf(e.params);
  // (A day's record reads the model as a restore of that moment reads it: the readings' dead band (engine holdShown) started over. The bedside dead band holds the
  // portal and the caval readings each up to a printed step behind, so the PPG, their difference, could sit two steps from what the same moment restored reads
  // (hist-psvd Day 48: 11.7 recorded, 11.9 restored, 5 Dec 2026; tests/timeline-moments.test.ts). The band the page runs on is the engine's, kept as it was.)
  const note = () => {
    const held = e._held;
    e._held = null;
    const m = computeMetrics(e);
    e._held = held;
    feed.adopt({ jump: false, clock: 'disease', day: e.day, metrics: m as Record<string, unknown>, params: e.params, bands: e.bands, Pf: e.Pf ?? e.P }, 0);
  };
  const drain = () => {
    for (const ev of e.newEvents.splice(0)) {
      // (what only a scope sees is held for the next scope whenever it formed, the settling days too: varices that were large before the course began are found at its first
      // scope, as in life, not lost because the model raised them before Day 3. The repeat filter is the scope's: each scope tells what still holds, scope() below.)
      if ((ENDOSCOPIC as readonly string[]).includes(ev.id)) { unseen.set(ev.id, ev); continue; }
      if (settled && ev.day < (c.settle ?? SETTLING_DAYS)) continue;
      const was = lastEv.get(ev.id);
      if (was != null && e.day - was < REPEAT_DAYS && ev.severity !== 'critical') continue;
      lastEv.set(ev.id, e.day);
      entries.push({ kind: 'event', label: ev.title, day: ev.day, t: round(ev.t, 2), ...(ev.detail ? { detail: ev.detail } : {}), sev: ev.severity, evId: ev.id });
    }
  };
  /** A scope: what it sees is told now, on this day, if it still holds (the engine keeps each event's state), and what no longer holds was never seen. */
  const scope = () => {
    for (const [id, ev] of unseen) {
      if (!e.evState?.[id]?.active) continue;
      lastEv.set(id, e.day);
      entries.push({ kind: 'event', label: ev.title, day: e.day, t: round(e.t, 2), ...(ev.detail ? { detail: ev.detail } : {}), sev: ev.severity, evId: id });
    }
    unseen.clear();
  };
  /** the model's clock a little on (the page's frames run between days), so a condition that holds is raised: events need model time to hold (events.js HOLD_S) */
  const watch = (steps: number, dt: number, every = 1, quiet = false) => {
    const was = e.quiet; e.quiet = quiet;
    for (let i = 0; i < steps; i++) { e.step(dt); if (i % every === 0) detectEvents(e); }
    e.quiet = was; drain();
  };

  entries.push({ kind: 'start', label: c.name, day: 0, t: round(e.t, 2), params: structuredClone(e.params) });
  note();

  /** Treat's own words for what a step changed, as Timeline.flush words it (what is on that was not, and what is off that was), without what the disease itself moved */
  const change = (s: Step) => {
    const after = labelsOf(e.params), parts: string[] = [], keys: string[] = [];
    for (const [k, l] of after) if (baseline.get(k) !== l && !isQuiet(c.quiet, k)) { parts.push(l); keys.push(k); }
    for (const [k, l] of baseline) if (!after.has(k) && !isQuiet(c.quiet, k)) parts.push(removedLabel(k, l));
    baseline = after;
    const label = s.label ?? (parts.length ? parts.slice(0, 3).join(' · ') + (parts.length > 3 ? ` · +${parts.length - 3} more` : '') : 'Change');
    entries.push({ kind: 'change', label, day: e.day, t: round(e.t, 2), ...(s.detail ? { detail: s.detail } : {}), keys, ...(s.id ? { step: s.id } : {}), params: structuredClone(e.params) });
  };
  /** a line the course adds that the model does not raise (a step's `note`) */
  const addNote = (s: Step) => {
    if (!s.note) return;
    const { title, detail, sev } = s.note;
    entries.push({ kind: 'event', label: title, day: e.day, t: round(e.t, 2), detail, sev, evId: 'COURSE_' + (s.id ?? 'NOTE'), ...(s.id ? { step: s.id } : {}) });
  };
  const act = (s: Step) => {
    if (s.act === 'bleed') {
      e.rupture(s.site ?? 'VAR', 0.6); watch(BLEED_SECONDS * 10, 0.1, 5);
      const r = entries.find((x) => x.evId === 'VARIX_RUPTURE' && x.day === e.day);
      if (r && s.id) r.step = s.id;
      // (the model as it bleeds, before anything is done: the case stops here, and the story ends the bleed's moment at it, timeline/story.ts endsBleed)
      if (r) r.snap = e.snapshot();
      return;
    }
    // (a tap drains all the fluid there is, and its title says what the engine took off: one number, the one the card's "Ascites 3.8 → 0.0 L" reads before the tap)
    let a: { kind: string; mL?: number; albumin?: boolean } = { kind: 'band' };
    // (a tap is a step of the record, as on the page: send.ts STEPS)
    if (s.act === 'band') e.band();
    else { a = { kind: 'paracentesis', mL: e.paracentesis(e.slow.ascites, true), albumin: true }; feed.markStep(); }
    drain();
    entries.push({ kind: 'change', label: actionLabel(a), day: e.day, t: round(e.t, 2), action: true, ...(s.id ? { step: s.id } : {}), ...(s.detail ? { detail: s.detail } : {}) });
    baseline = labelsOf(e.params);   // (the albumin the tap gave is not a change anyone made)
  };

  for (let d = 0; d < c.days; d++) {
    for (const r of c.ramps ?? []) if (d >= r.from && d <= r.to) e.setParams(deepMerge(e.params, nest(r.key, r.a + (r.b - r.a) * (d - r.from) / Math.max(1, r.to - r.from))));
    for (const s of c.steps.filter((x) => x.day === d)) {
      // (a scope's own line comes first, then what it found, then what is done about it)
      if (s.scope) addNote(s);
      if (s.scope || s.act === 'band') scope();
      if (s.act) act(s);
      if (s.set) {
        // (a step sets something the patient does not already have: a step that changes nothing (the preset already carries it) is a "Change" that moves nothing on its card.
        // A step on the day a ramp begins names what the ramp starts (the pregnancy's first gestation), so it may find it already set.)
        const was = JSON.stringify(e.params), ramped = (c.ramps ?? []).some((r) => r.from === d);
        e.setParams(deepMerge(e.params, s.set));
        if (JSON.stringify(e.params) === was && !ramped) throw new Error(`${c.id}: the step of Day ${d}${s.id ? ` (${s.id})` : ''} changes nothing: the patient already has it`);
        e.settle(); change(s);
      }
      // (a bleed ends by the model's own rule: a band, the glue's seal (the engine's setParams), the balloon, or the clot; the days list carries the engine's words)
      if (!s.scope) addNote(s);
      note();   // (the same day again: a change is a step in the days list)
    }
    // (A day the story headlines keeps the model as it was at the day's end, after all of its steps, so "Show on the figure" can go back to it: a bleed's day is after the band.
    // Day 0 keeps it too: playing the case (ui/case) starts there, as the patient came.)
    if (d === 0 || entries.some((x) => x.day === e.day && isKeyEntry(x))) moments.set(e.day, e.snapshot());
    e.advanceDays(1, { noRupture: true, silent: true });
    watch(4, 0.1, 1);
    // (The live look raises the day's events; the day's record and the model it keeps are the settled day, as a restore of it reads, not an instant of
    // the breath: a pause of the beat moves no blood since hales-engine 8608956, so settling after it is free. A bleed under way is a process, left to run.)
    if (!e.bleed.active) e.settleQuick();
    if (e.bleed.active && e.day - e.bleed.day > BLEED_END_DAYS) {
      throw new Error(`${c.id}: the bleed of Day ${e.bleed.day} is still going on Day ${e.day}: a band, or a step with stopsBleed, must end it`);
    }
    note();
    if (onDay) onDay(e, computeMetrics(e), e.day);
  }

  const m = computeMetrics(e) as M, p = e.params, lab = labelsOf(p);
  const meds = [...lab].filter(([k]) => TREATMENTS(k)).map(([, l]) => l);
  const sg = p.stentGeom?.TIPS;
  const thr = Object.values(p.thrombus as Record<string, number>);
  const now: Now = {
    day: e.day, hvpg: round(m.hvpg, 2), ppg: round(m.ppg, 2), pv: round(m.pv ?? 0, 2), ascitesL: round(m.ascites.volume / 1000, 2), shunt: round(m.shuntFraction, 3),
    tipsMm: p.tips?.on ? p.tips.d : null, stentCm: p.tips?.on ? sg?.len ?? 8 : null, clot: thr.length ? round(Math.max(...thr), 3) : null, meds,
  };
  // the last change carries today's snapshot, so Undo can come back to today from an earlier moment (entry snapshots are the model's own)
  const days: DaySample[] = feed.days.map((d) => ({ day: d.day, v: Object.fromEntries(Object.entries(d.v).map(([k, v]) => [k, round(v)])), ...(d.start ? { start: true } : {}) }));
  entries.sort((a, b) => a.day * 86400 + a.t - (b.day * 86400 + b.t));
  // (each moment goes on the last line of its day: the model then is the day's end, so the lines before it on that day are its past, not its future)
  for (const [day, snap] of moments) { const i = entries.findLastIndex((x) => x.day === day); if (i >= 0) entries[i]!.snap = snap; }
  return { id: c.id, days, entries, snap: e.snapshot(), now };
}

/** What the menu keeps eagerly of a baked history (the row, and the little course in its card). */
export function metaOf(c: Course, b: Baked): HistoryMeta {
  const step = Math.max(1, Math.round(b.days.length / 40));
  const pv = b.days.filter((_, i) => i % step === 0 || i === b.days.length - 1).map((d) => round(d.v.CONF ?? 0, 1));
  const tone = (sev?: string): Tone => (sev === 'ok' ? 'ok' : sev === 'caution' ? 'caution' : sev === 'danger' || sev === 'critical' ? 'danger' : 'info');
  // (the story's own days, named: what the little chart marks are the course's steps, in their own words)
  const marks: HistoryMeta['marks'] = [];
  for (const e of b.entries) {
    const word = e.step ? MARK_WORD[e.step] : undefined;
    if (word) marks.push({ day: e.day, word, tone: e.kind === 'change' ? 'change' : tone(e.sev) });
  }
  return {
    id: c.id, name: c.name, short: c.short, group: c.group, where: c.where, preset: c.preset, months: Math.round(c.days / 30.4), state: stateOf(b.now, c.state), story: storyOf(c), path: c.path,
    pv, days: c.days, max: Math.max(12, Math.ceil(Math.max(...pv) / 4) * 4), marks: marks.sort((a, z) => a.day - z.day), chapters: chaptersOf(c), ...playOf(c, b),
    counts: { events: b.entries.filter((x) => x.kind === 'event').length, medicines: medCount(b) },
  };
}
/** A course's chapters as days: each anchor is a step's day or a ramp's start. An anchor that names nothing is an error (the generator stops), never a chapter at a guessed day. */
export function chaptersOf(c: Course): { from: number; label: string }[] {
  return c.chapters.map((ch, i) => {
    if (!ch.at) { if (i) throw new Error(`${c.id}: chapter "${ch.label}" has no anchor`); return { from: 0, label: ch.label }; }
    const at = ch.at;
    const day = typeof at === 'string' ? c.steps.find((s) => s.id === at)?.day : 'day' in at ? at.day : c.ramps?.find((r) => r.key === at.ramp)?.from;
    if (day == null) throw new Error(`${c.id}: chapter "${ch.label}" is anchored to ${JSON.stringify(at)}, which the course does not have`);
    return { from: day, label: ch.label };
  });
}
/** What playing the case needs of the course (ui/case): its ramps (the disease between stops) and its own stops, each anchored to its day. A stop anchored to a step the course does not have,
 *  or to a day the story does not headline (no model is kept there to stop on), is an error (the generator stops), never a stop at a guessed day. */
export function playOf(c: Course, b: Baked): { play?: NonNullable<HistoryMeta['play']> } {
  const keyDays = new Set([0, b.snap.day, ...b.entries.filter((e) => isKeyEntry(e)).map((e) => e.day)]);
  const stops = (c.play?.stops ?? []).flatMap(({ at, ...rest }) => {
    // (an event's stop is on the first day the story headlines it: the engine's day, read from the course as played, never typed)
    const day = typeof at === 'string' ? c.steps.find((s) => s.id === at)?.day
      : 'event' in at ? b.entries.find((e) => e.evId === at.event && isKeyEntry(e))?.day : at.day;
    if (day == null) throw new Error(`${c.id}: a case stop is anchored to ${JSON.stringify(at)}, which the course does not have`);
    if (keyDays.has(day)) return [{ day, ...(typeof at === 'string' ? { step: at } : {}), ...rest }];
    // (a stop anchored to a typed day the engine raised something on: an engine re-sync can move that day. The stop is let go with a word, never put on a day with no kept model
    // (anchor such a stop to its event, { event }, which moves with the engine); a step's own day never moves, so a stop anchored to a step that does not headline is an error)
    if (typeof at === 'string') throw new Error(`${c.id}: a case stop on Day ${day}, a day the story does not headline (add a step with a note there)`);
    console.warn(`${c.id}: the case stop on Day ${day} is let go: the story no longer headlines that day (the engine's events moved; anchor it again in courses.ts)`);
    return [];
  });
  const play = { ...(c.ramps?.length ? { ramps: c.ramps.map((r) => ({ ...r })) } : {}), ...(stops.length ? { stops } : {}) };
  return Object.keys(play).length ? { play } : {};
}
const MARK_WORD: Record<string, string> = {
  carvedilol: 'Carvedilol', bleed: 'Bled', band: 'Banded', tips: 'TIPS', tap1: 'Tap', tap2: 'Tap', tap3: 'Tap', anticoag: 'Anticoagulation', angioplasty: 'Angioplasty', doppler: 'Doppler',
  daa: 'Antiviral', svr: 'Cured', abstain: 'Abstinent', diurOff: 'Diuretics off', recomp: 'Recompensated', brto: 'BRTO',
  preg: 'Pregnant', egd: 'Scope', prop: 'Propranolol', third: 'Pressure up', delivery: 'Delivery', hf: 'Heart treated', confusion: 'Confusion',
};
/** how many different medicines the history ran (Treat's drugs, diuretics, anticoagulation): the card's "3 medicines" */
const medCount = (b: Baked): number => {
  const keys = new Set<string>();
  for (const x of b.entries) if (x.params) for (const [k] of labelsOf(x.params)) if (TREATMENTS(k)) keys.add(k);
  return keys.size;
};
export { lengthWords };
