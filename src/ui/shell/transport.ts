// The play bar's reach into the engine: play and pause, the speed ladder, the jumps, restart, settle. Each is one message to the worker, as the original timeline sends it
// (main.js setSpeed, timeline.js jump). The play bar reads the engine's state back through `syncTransport`, which writes the store only when a shown word changes.
import { engine, live, type EngineFrame } from '../../engine/index.ts';
import { clock } from '../../clock/frame.ts';
import { useShell } from './store.ts';
import { jumpAhead } from '../timeline/index.ts';
import { restartPatient } from '../patients/index.ts';
import { guarded } from '../case/guard.ts';

/** the original: timeline.js fmtClock. A day count once days have passed; minutes and seconds (or hours) before. */
export function fmtClock(t: number, day: number): string {
  if (day > 0) return `Day ${day}`;
  const s = Math.max(0, Math.floor(t)), m = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** the disease clock is the one the play bar runs (its days change the patient's course; the heart's seconds do not) */
const daysRun = (): boolean => useShell.getState().transport.lapse > 0;
/** Play or pause. Running the disease clock in a case asks first (case/guard.ts); pausing never does. */
export const play = (running: boolean): void => {
  const go = () => engine().send({ type: 'run', running });
  if (running && daysRun()) guarded('time', '', go); else go();
};
/** (the LIVE model's running state: the shown frame is a pinned one in Compare's Then and a forged one in Force, and says nothing about the model) */
export const togglePlay = () => play(!(live.frame?.running ?? useShell.getState().transport.running));
/** A speed just asked for: the next frames may still carry the old one (they were posted before the worker saw the message), so the pill keeps the asked value until a frame agrees or this runs out. */
let asked: { speed: number; clock: 'hemo' | 'disease'; until: number } | null = null;
const ASK_MS = 600;
/** The pill takes the asked speed at once (a frame corrects it if the worker did not take it: `mirrorTransport`). */
export function askSpeed(v: number, lapse: boolean): void {
  useShell.getState().setTransport({ ...useShell.getState().transport, speed: lapse ? useShell.getState().transport.speed : v, lapse: lapse ? v : 0 });
  asked = { speed: v, clock: lapse ? 'disease' : 'hemo', until: clock.now() + ASK_MS };
}
export function setSpeed(v: number, lapse: boolean): void {
  // (the days running already, a new pace of them is the disease clock run: in a case it asks first)
  if (lapse && v > 0 && (live.frame?.running ?? useShell.getState().transport.running)) { guarded('time', '', () => { sendSpeed(v, lapse); }); return; }
  sendSpeed(v, lapse);
}
function sendSpeed(v: number, lapse: boolean): void {
  askSpeed(v, lapse);
  engine().send(lapse ? { type: 'run', speed: v, clock: 'disease' } : { type: 'run', speed: v, clock: 'hemo' });
}
/** A jump of the disease clock, recorded in History (ui/timeline). */
export const jump = (days: number | 'event') => jumpAhead(days);
export const settle = () => engine().send({ type: 'settle' });
export const restart = () => { void restartPatient(); };
/** One fixed step of the clock the play bar runs, the model paused after it: the engine's `step` (STEP_HEMO_S model seconds at the bedside, STEP_DAYS on the disease clock).
 *  (App review I-19, 3 Dec 2026: it ran the model for 60 ms of page time, so the step grew with the speed and shrank on a slow device.) */
export const step = (): void => {
  const go = () => { engine().send({ type: 'step' }); };
  if (daysRun()) guarded('time', '', go); else go();
};

/** Start mirroring the engine into the store (call once, after the engine has booted). The clock's engine phase reads the newest frame; the store changes only
 *  when the running state, the speed or the clock's words do. A settled model posts a frame once a second (its heartbeat), not at every check, so a quarter-second tick
 *  carries the seconds on between the frames (`mirrorTransport` `since`). Returns the remover. */
export function syncTransport(): () => void {
  let seen: { f: object; at: number } | null = null;
  const since = (): number => { const f = live.frame; if (!f) return 0; if (seen?.f !== f) seen = { f, at: clock.nowReal() }; return (clock.nowReal() - seen.at) / 1000; };
  const off = clock.on('engine', () => { if (live.frame) mirrorTransport(live.frame, since()); }, 0, { name: 'transport' });   // (the model's own frame, whatever the figure shows)
  const tick = clock.every(() => { if (live.frame?.running) mirrorTransport(live.frame, since()); }, SECONDS_TICK_MS, 'transport-seconds');
  return () => { off(); clock.cancel(tick); };
}
/** How often the play bar's seconds are looked at between frames, ms of real time. */
const SECONDS_TICK_MS = 250;
/** The longest the seconds are carried on without a new frame, s (a frame comes at least every second; a stalled worker stops the count rather than run on). */
const CARRY_MAX_S = 1.5;
let shownT = -Infinity;
/** The play bar's words from one engine frame. The worker owns the speed and the clock: it puts both back on a rupture, when a lapse ends, on every morph and on a `lapse` message,
 *  so the pill follows the frame (audit W6); a speed just asked for stands until a frame agrees or ASK_MS runs out. */
export function mirrorTransport(f: Pick<EngineFrame, 't' | 'day' | 'running' | 'speed' | 'clock'>, since = 0): void {
  const s = useShell.getState().transport;
  // (the seconds of a bedside clock that runs are carried on from the frame by the time since it came, never backwards by less than 2 s: the next frame says where the model really is)
  let t = f.t;
  if (f.running && f.clock === 'hemo' && f.day === 0) {
    t = f.t + Math.min(Math.max(0, since), CARRY_MAX_S) * (f.speed || 1);
    if (t < shownT && shownT - t < 2) t = shownT;
    shownT = t;
  } else shownT = -Infinity;
  const time = fmtClock(t, f.day);
  let { speed, lapse } = s;
  if (asked && (clock.now() > asked.until || (f.clock === asked.clock && f.speed === asked.speed))) asked = null;
  if (!asked) { if (f.clock === 'disease') lapse = f.speed; else { speed = f.speed; lapse = 0; } }
  const same = s.running === f.running && s.time === time && s.day === f.day && s.speed === speed && s.lapse === lapse;
  if (!same) useShell.getState().setTransport({ ...s, running: f.running, time, day: f.day, speed, lapse });
}
