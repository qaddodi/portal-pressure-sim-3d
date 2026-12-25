// The session kept across a reload, on the real app (the rules and the record are session-store.ts). While the page runs, the learner's session is written to this tab's sessionStorage a moment
// after anything changes (a change, a jump, a patient, the view, a slide), every few seconds while the clock runs, and when the page is hidden (an iPhone that discards the tab does it from
// there). On the next load of the same tab (a reload, or a tab the browser discarded and reopened) it is put back, and the talk is opened at the slide it was left on.
import { latest, START_PRESET } from '../../engine/index.ts';
import { clock, type TimerId } from '../../clock/frame.ts';
import { talkOn, talkId } from '../../state/deck.ts';
import { useUi } from '../ui-store.ts';
import { slideIdAt } from '../deck/slide-at.ts';
import { useShell } from '../shell/store.ts';
import { onParamsChange } from '../action/params.ts';
import { timeline } from '../timeline/index.ts';
import { UI } from '../strings.generated.ts';
import { isHistory } from '../histories/meta.ts';
import { isYours } from '../readings/yours.ts';
import { goToView } from '../shell/view-actions.ts';
import type { ViewId } from '../shell/views.ts';
import { captureSession, putSession, type KeptSession } from './keep.ts';
import { SESSION_KEY, decodeSession, encodeSession, restoreWanted, worthRestoring, type SavedFree, type SavedSession } from './session-store.ts';
import { KEEP_WORDS } from './keep-words.ts';

/** How long after the last change the record is written, and how often it is refreshed while the clock runs. */
export const WRITE_AFTER_MS = 1200, WRITE_EVERY_MS = 10000;

const store = (): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } };

const toSaved = (k: KeptSession): SavedFree => ({
  presetId: k.presetId, patientId: k.patientId, label: k.label, snap: k.snap, view: useShell.getState().view,
  timeline: k.timeline, base: k.changes.base, days: k.days,
});
const fromSaved = (f: SavedFree): KeptSession => ({
  presetId: f.presetId, patientId: f.patientId, label: f.label, snap: f.snap, timeline: f.timeline,
  changes: { base: f.base, past: [], future: [] }, days: f.days,
});

let lastFree: SavedFree | null = null;
let timer: TimerId | undefined, running = false, again = false, started = false, lastAt = '';

/** Write the record now: the free-play session as it stands (while a talk is on, the one from before it), and the talk's place. */
export async function writeSession(): Promise<void> {
  const s = store();
  if (!s || !started) return;
  if (running) { again = true; return; }
  running = true;
  try {
    if (!talkOn()) { const k = await captureSession(); if (k) lastFree = toSaved(k); }
    const u = useUi.getState(), sid = slideIdAt(u.stops, u.pos.stop);
    const talk = talkOn() ? { id: talkId() ?? '', slide: u.pos.stop, ...(sid ? { slideId: sid } : {}) } : null;
    const rec: SavedSession = { v: 1, free: lastFree, talk: talk?.id ? talk : null };
    if (!rec.free && !rec.talk) return;   // (nothing yet: a record of an earlier page is not replaced by an empty one)
    try { s.setItem(SESSION_KEY, encodeSession(rec)); } catch { /* storage full or blocked: the session is not kept, nothing else is lost */ }
  } catch { /* the model could not give its moment: the last record stands */ } finally {
    running = false;
    if (again) { again = false; touch(); }
  }
}
/** Something changed: write soon (the newest change restarts the wait, so a slider drag is one write). */
function touch(): void {
  clock.cancel(timer);
  timer = clock.after(() => { void writeSession(); }, WRITE_AFTER_MS, 'session-write');
}

/** Writes nothing more on this page (Privacy's Clear my data, just before it leaves). */
export const dropSessionKeep = (): void => { started = false; clock.cancel(timer); };

/** Start keeping the session. Returns the remover. */
export function startSessionKeep(): () => void {
  if (started) return () => undefined;
  started = true;
  const offs: (() => void)[] = [
    timeline.onChange(touch),
    onParamsChange(touch),
    useShell.subscribe((s, p) => { if (s.view !== p.view || s.patientId !== p.patientId) touch(); }),
    useUi.subscribe((s, p) => { if (s.pos.stop !== p.pos.stop || s.deck !== p.deck) touch(); }),
  ];
  // (while the clock runs, the moment moves on with no change to say so: refreshed every few seconds from the newest frame)
  const tick = clock.every(() => { const f = latest.frame; const at = f ? `${f.day}:${Math.round(f.t)}` : ''; if (at !== lastAt) { lastAt = at; touch(); } }, WRITE_EVERY_MS);
  const hide = () => { if (document.visibilityState === 'hidden') { clock.cancel(timer); void writeSession(); } };
  document.addEventListener('visibilitychange', hide);
  addEventListener('pagehide', hide);
  return () => { started = false; clock.cancel(timer); clock.cancel(tick); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', hide); for (const o of offs) o(); };
}

/** This load's navigation type ("reload", "back_forward", "navigate"), where the browser says. */
const navType = (): string | undefined => { try { return (performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined)?.type; } catch { return undefined; } };

/** The record to bring back on this load, or null: none, a fresh visit, or nothing left in it that this version has. */
export function savedForThisLoad(): SavedSession | null {
  if (!restoreWanted(navType())) return null;
  const rec = decodeSession((() => { try { return store()?.getItem(SESSION_KEY) ?? null; } catch { return null; } })());
  if (!rec) return null;
  // (a patient this version no longer has is left out, not guessed at)
  const known = (id: string | null) => !!id && (isHistory(id) || isYours(id) || UI.presets.some((p) => p.id === id));
  const free = rec.free && known(rec.free.presetId) && worthRestoring(rec.free, START_PRESET) ? rec.free : null;
  return free || rec.talk ? { v: 1, free, talk: rec.talk } : null;
}

/** Put the free-play session back: the model's own moment and History, then the view it was on. */
export function restoreFree(f: SavedFree): void {
  putSession(fromSaved(f));
  lastFree = f;
  if (f.view !== useShell.getState().view && useShell.getState().ready[f.view as ViewId]) goToView(f.view as ViewId);
  useShell.getState().say(KEEP_WORDS.resumed(f.label || 'your patient'));
}
