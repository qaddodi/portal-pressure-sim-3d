// The model's moment for a snapshot, made the same every time (docs/snapshot.md). A talk's slide eases the live model to the slide's saved state ('morph', or 'restore'), and the model then
// runs on at the bedside until the snapshot pauses it: the paused moment was wherever the page's slow frames had got to (the owner's run of 3ebae30d3, 12 Dec: the first and the repeated
// slide stopped at 59.104 and 62.640 s of model time). Here the saved state the page last eased to is put back exactly, paused, so the picture is always of the slide's own moment: the
// beat's phase, the breath and the eased means as the slide's state holds them. A body target's patient is loaded with the model paused, so its first moment is the load's own.
//
// Debug only: it watches what the page sends to the engine (the client's own send, wrapped once on a snapshot page) and sends one 'restore' of a state the page itself sent. Nothing
// is changed on a page without ?capture&snapshot.
import { engine, latest, live } from '../../engine/index.ts';
import { clock } from '../../clock/frame.ts';
import type { ToWorker } from '../../engine/hales/host/protocol.d.ts';
import { afterReal, note, whenTags, lap } from './host-lib.ts';
import { SnapshotError } from './types.ts';
import type { Req } from './coordinator.ts';

/** What the page sent that leaves the live model somewhere other than one saved state: a new patient, new settings, an action, days, a step or a settle. */
const UNPINS = new Set<ToWorker['type']>(['init', 'preset', 'reset', 'setParams', 'action', 'advance', 'lapse', 'lapseFast', 'step', 'settle', 'preroll']);
/** What changes the model after the saved state and must be sent again after it is put back (a slide that turns the breath off as it begins). */
const AFTER = new Set<ToWorker['type']>(['breath']);

type Snap = { t?: number } & Record<string, unknown>;
let saved: Snap | null = null;
/** The saved state last put back (pinModel): while the page has sent no other, the model is still pinned at it. */
let pinned: Snap | null = null;
/** The page has eased to a saved state since the last pin (a beat's own state), or never pinned one: put back again. */
export const pinStale = (): boolean => saved !== pinned;
/** The saved state the page last eased to (a new one is a new slide's own moment): a change of it across a write says the page has sent its state for the model. */
export const savedState = (): unknown => saved;
let after: ToWorker[] = [];
/** What the page sent that set or dropped the saved state, newest last (the log says it at each pin: which message the moment came from). */
const sent: string[] = [];
let tapped: object | null = null;
/** Counts every message that moves the live model (a saved state, a patient, settings, an action, days, a step, a play):
 *  a body target's own paused load is still the model's moment while it is unchanged. */
let moves = 0;
export const modelMoves = (): number => moves;

/** Wraps the live engine client's send once (again if the client was made anew): each saved state the page eases to is kept, anything that moves the model off it forgets it. */
export function tapEngine(): void {
  let c: ReturnType<typeof engine>;
  try { c = engine(); } catch { return; }
  if (tapped === c) return;
  tapped = c;
  const send = c.send.bind(c);
  c.send = (m: ToWorker): void => {
    if (m.type === 'morph' || m.type === 'restore') {
      saved = (m as { snap: Snap }).snap; after = []; moves++;
      sent.push(`${m.type} ${String((m as { ms?: number }).ms ?? '')} at ${Math.round(clock.nowReal())}`);
    }
    else if (UNPINS.has(m.type)) { saved = null; after = []; moves++; sent.push(`${m.type} at ${Math.round(clock.nowReal())}`); }
    else if (AFTER.has(m.type)) { after.push(m); moves++; }
    else if (m.type === 'run' && (m as { running?: boolean }).running) moves++;
    send(m);
  };
}

/** Puts the model back on the saved state the page last eased to, paused, and waits for the frame of it. Returns what it did, for the shot's record ('' when there was no saved state:
 *  the moment is then the one the pause found, and the record says so). */
export async function pinModel(r: Req): Promise<string> {
  tapEngine();
  const snap = saved;
  if (!snap || !Number.isFinite(snap.t)) { note('model moment: no saved state to put back (the moment is where the pause found it)'); return ''; }
  const c = engine();
  // (sent past the tap: putting the same state back is not a move of the model)
  const raw = Object.getPrototypeOf(c).send.bind(c) as (m: ToWorker) => void;
  const before = live.frame?.gen;
  let tp = clock.nowReal();
  raw({ type: 'restore', snap });
  for (const m of after) raw(m);
  raw({ type: 'run', running: false });
  // (the worker answers in the order it works: once this answer is in, the restore has been made; then a frame of it is waited for)
  note(`model moment: restore sent (the page's last sends: ${sent.slice(-4).join(', ') || 'none'})`);
  const ws = await c.request({ type: 'perfStats' }) as { jobs?: Record<string, number>; jobMs?: number; busy?: number; steps?: number; secs?: number; maxGap?: number } | undefined;
  // (what the worker spent since it was last asked, by job: the restore waits behind whatever the slide sent before it, in order)
  const jobs = Object.entries(ws?.jobs ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
  const said = `${Math.round(ws?.jobMs ?? 0)} ms of jobs, ${Math.round(ws?.busy ?? 0)} ms stepping, ${ws?.steps ?? 0} steps`;
  const when = `the worker answered ${Math.round((ws?.secs ?? 0) * 1000)} ms after the reset's count began, its longest gap ${Math.round(ws?.maxGap ?? 0)} ms`;
  note(`model moment: the worker answered (its jobs since last asked: ${jobs || 'none'}; ${said}; ${when})`);
  tp = lap('model.pin_worker', tp);
  if (!r.live()) return '';
  const t = snap.t!;
  // A different slide can have the same time. restore increments the worker's generation.
  const ready = () => {
    const f = live.frame;
    return !!f && latest.frame === f && f.gen !== before && f.running === false && Math.abs(f.t - t) < 1e-9;
  };
  let cancel = (): void => {};
  try {
    await Promise.race([
      whenTags(r, ready, () => { clock.invalidate('snapshot-pin', { draws: 'dom' }); }),
      new Promise<void>((ok) => { cancel = afterReal(5000, ok); r.onEnd(cancel); }),
    ]);
  } finally { cancel(); }
  lap('model.pin_frame', tp);
  if (!r.live()) return '';
  if (!ready()) throw new SnapshotError('pin-unconfirmed', 'model', `No new paused live frame confirmed the restore at t=${t}`);
  pinned = snap;
  note(`model moment: the slide's saved state put back, paused at t=${t.toFixed(3)} s`);
  return `pinned at ${t.toFixed(3)} s`;
}
