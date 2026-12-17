// The snapshot coordinator: one request owns the page until the runner lets its ticket go (docs/snapshot.md). A small state machine over a `Host` (host.ts is the app's;
// a Node test hands in one made of controlled promises). It walks the phases in order (reset, model, ui, settle, commit), never skips a wait, and hands back a Ticket only
// when the state it was asked for is on the screen and a completed draw belongs to it. Pure of the page, so a late answer from an old request finds the request gone.
import { PHASES, SnapshotError, isBody, type AnyTarget, type Facts, type SnapPhase, type Stats, type Ticket, type Verdict } from './types.ts';

/** What the coordinator hands each phase: is this request still the live one, and a way to put a cleanup on its end (a listener, a timer). */
export interface Req {
  readonly revision: number;
  live(): boolean;
  onEnd(fn: () => void): void;
}
export interface Keys { renderKey: string; modelKey: string; layoutKey: string; actualView: Ticket['actualView']; actualPreset: string; frozen?: boolean }

type Target = AnyTarget;
export interface Host {
  /** monotonic milliseconds (the page's own clock: performance.now) */
  now(): number;
  /** an in-app deadline on the real clock (clock.afterReal): calls `fn` once after `ms`; returns the canceller */
  after(ms: number, fn: () => void): () => void;
  /** a deadline of this target's own for a phase, ms of real time (the first Lobule of a page takes minutes on a software renderer); the default limit when it says nothing */
  deadline?(t: Target, phase: SnapPhase): number | undefined;
  /** may this target be photographed at all? Throws a SnapshotError (`unsupported-moving`: an instrument that is a moving trace, no still of it is true) before anything moves. Optional. */
  accept?(t: Target): Promise<void>;
  /** what the page can still say about the target once it is still (a slide: the talk, the id it resolved, the stop and beat, what its cards print);
   *  throws when the page is not where the target says. Optional. */
  finish?(t: Target, r: Req): Promise<Ticket['slide']>;
  /** close what the target does not want open and put hand pan, zoom and orbit back; never change view (the ui phase goes straight to the target's) */
  reset(t: Target, r: Req): Promise<void>;
  /** the patient loaded through the app's own flow, a frame of it adopted, the model paused and the worker's word for it in; throws a SnapshotError for a refused or false load */
  model(t: Target, r: Req): Promise<void>;
  /** the look, the view, the panel, the orbit, through their existing owners */
  ui(t: Target, r: Req): Promise<void>;
  /** wait until nothing is arriving; resolves '' when still, else what was still moving after the cap */
  settle(t: Target, r: Req): Promise<string>;
  /** ask for one figure draw if the state changed, wait for a draw that belongs to this request and for the tags phase after it */
  commit(t: Target, r: Req): Promise<void>;
  /** wait a short real moment and say whether the figure drew in it (a late label or a panel that moved the camera draws again) */
  quiet(r: Req): Promise<boolean>;
  draws(): number;
  /** who asked for frames so far, by tag (the clock's `askedBy`): the reason a picture drew while it was photographed names the askers. Optional. */
  asked?(): readonly (readonly [string, number])[];
  /** a line in the page's own log as each phase starts and ends (a run stopped by the runner's cap reads where the time went). Optional. */
  mark?(line: string): void;
  keys(): Keys;
  facts(): Facts;
  /** the parts of the phases, real ms by name (`model.pin`): cleared with the phases at the start of a request and of a step, read with the stats. Optional. */
  laps?(): Record<string, number>;
  lapsClear?(): void;
}

export interface Limits {
  /** the longest each phase may take (ms of real time); the model phase includes a first patient load */
  phaseMs: Record<SnapPhase, number>;
  /** settle, commit, quiet again at most this many times before the state is called not converged */
  passes: number;
}
export const DEFAULT_LIMITS: Limits = { phaseMs: { reset: 8000, model: 60000, ui: 30000, settle: 30000, commit: 40000 }, passes: 4 };

export function createCoordinator(host: Host, limits: Limits = DEFAULT_LIMITS) {
  let revision = 0;
  interface Owner { askedAt?: readonly (readonly [string, number])[]; ticket: Ticket | null; ends: (() => void)[]; revision: number; req: Req; target: Target }
  let owner: Owner | null = null;
  const stat: Stats = { draws: 0, phases: {}, revision: 0, busyRejects: 0 };

  const end = (o: Owner) => { for (const f of o.ends.splice(0)) { try { f(); } catch { /* a cleanup that throws never keeps the page held */ } } };

  /** Runs one phase with its own deadline. A step that finishes after the deadline finds its request gone (`live()` false) and changes nothing. */
  async function phase<T>(name: SnapPhase | 'quiet', o: Owner, run: () => Promise<T>, limitOf: SnapPhase = name as SnapPhase, target?: Target): Promise<T> {
    const t0 = host.now(), limit = (target && host.deadline?.(target, limitOf)) || limits.phaseMs[limitOf];
    let cancel = (): void => {};
    const timeout = new Promise<never>((_, no) => { cancel = host.after(limit, () => { no(new SnapshotError('timeout', limitOf, `${name} took longer than ${limit} ms`)); }); });
    host.mark?.(`${name} start`);
    try { return await Promise.race([run(), timeout]); }
    finally {
      cancel(); host.mark?.(`${name} end, ${Math.round(host.now() - t0)} ms`);
      stat.phases[name] = Math.round(((stat.phases[name] ?? 0) * (name === 'settle' || name === 'commit' || name === 'quiet' ? 1 : 0) + (host.now() - t0)) * 10) / 10; }
  }

  async function prepare(target: Target): Promise<Ticket> {
    if (owner) { stat.busyRejects++; throw new SnapshotError('busy', 'busy', `the page is held by request ${owner.revision}; release its ticket first`); }
    const rev = ++revision, req: Req = { revision: rev, live: () => owner === me, onEnd: (f) => { me.ends.push(f); } };
    const me: Owner = { ticket: null, ends: [], revision: rev, req, target };
    owner = me; stat.revision = me.revision; stat.phases = {}; host.lapsClear?.();
    try {
      await phase('reset', me, async () => { await host.accept?.(target); await host.reset(target, req); }, 'reset', target);
      await phase('model', me, () => host.model(target, req), 'model', target);
      await phase('ui', me, () => host.ui(target, req), 'ui', target);
      return await arrive(me, req, target);
    } catch (e) {
      // a failed or timed-out request lets go of the page and of everything it listened to; whatever it was waiting for is cancelled by `live()` going false
      owner = null; end(me); stat.draws = host.draws();
      throw e instanceof SnapshotError ? e : new SnapshotError('failed', 'commit', String((e as Error)?.message ?? e));
    }
  }

  /** The passes that end a request: settle, commit and the quiet wait until the figure draws no more, then the page's own word for where it stands and the ticket. Shared by `prepare` and `again`. */
  async function arrive(me: Owner, req: Req, target: Target): Promise<Ticket> {
    let why = '', converged = false;
    for (let pass = 0; pass < limits.passes && !converged; pass++) {
      why = await phase('settle', me, () => host.settle(target, req), 'settle', target);
      if (why) throw new SnapshotError('not-still', 'settle', `the page was still moving: ${why}`);
      await phase('commit', me, () => host.commit(target, req), 'commit', target);
      // (a late label, a font or a panel that moved the room draws again: the ticket would be of a picture that is already gone)
      converged = !(await phase('quiet', me, () => host.quiet(req), 'commit', target));
    }
    if (!converged) throw new SnapshotError('not-converged', 'commit', `the figure kept drawing after ${limits.passes} passes`);
    if (!req.live()) throw new SnapshotError('cancelled', 'commit', 'the request was replaced');
    const slide = host.finish ? await host.finish(target, req) : undefined;
    if (!req.live()) throw new SnapshotError('cancelled', 'commit', 'the request was replaced');
    const k = host.keys();
    const ticket: Ticket = { id: target.id, revision: me.revision, draw: host.draws(), ...k, ...(slide ? { slide } : {}) };
    if (isBody(target)) {
      if (k.actualView !== target.view) throw new SnapshotError('wrong-view', 'commit', `asked for ${target.view}, the page shows ${k.actualView}`);
      if (k.actualPreset !== target.preset) throw new SnapshotError('wrong-patient', 'commit', `asked for ${target.preset}, the page shows ${k.actualPreset}`);
    }
    me.ticket = ticket; stat.draws = host.draws(); me.askedAt = host.asked?.();
    return ticket;
  }

  /** The held request goes on: `step` changes the page (a press on a control of the slide, as a person's finger does), then the same passes make a NEW ticket of the state it ended on.
   *  The slide is not opened again, so a state after a press costs the passes only. The old ticket is no longer true (verify refuses it); a failure lets go of the page like a failed prepare. */
  async function again(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<Ticket> {
    const me = owner;
    if (!me || me.revision !== ticket.revision || me.ticket === null) throw new SnapshotError('not-held', 'busy', 'the ticket is not the held one: nothing to go on from');
    me.ticket = null; stat.phases = {}; host.lapsClear?.();
    try {
      await phase('ui', me, () => step(me.req), 'ui', me.target);
      return await arrive(me, me.req, me.target);
    } catch (e) {
      owner = null; end(me); stat.draws = host.draws();
      throw e instanceof SnapshotError ? e : new SnapshotError('failed', 'commit', String((e as Error)?.message ?? e));
    }
  }

  /** A step on the held page with no new picture: a control put back as it stood, so the next slide starts from the slide as it arrived. The ticket in hand is no longer true after it. */
  async function act(ticket: Ticket, step: (r: Req) => Promise<void>): Promise<void> {
    const me = owner;
    if (!me || me.revision !== ticket.revision) throw new SnapshotError('not-held', 'busy', 'the ticket is not the held one: nothing to act on');
    me.ticket = null;
    try { await phase('ui', me, () => step(me.req), 'ui', me.target); } catch (e) {
      owner = null; end(me);
      throw e instanceof SnapshotError ? e : new SnapshotError('failed', 'ui', String((e as Error)?.message ?? e));
    }
  }

  /** The tags that asked for frames since the ticket, with how many more asks each made (" (asked by: lobule-cells +1)"); empty when the host cannot say. */
  function askedSince(then: readonly (readonly [string, number])[] | undefined, now: readonly (readonly [string, number])[] | undefined): string {
    if (!then || !now) return '';
    const was = new Map(then);
    const by = now.map(([k, n]) => [k, n - (was.get(k) ?? 0)] as const).filter(([, d]) => d > 0);
    return by.length ? ` (asked by: ${by.map(([k, d]) => `${k} +${d}`).join(', ')})` : '';
  }

  function verify(ticket: Ticket): Verdict {
    const reasons: string[] = [];
    if (!owner || owner.ticket === null) reasons.push('no ticket is held');
    else if (owner.ticket.revision !== ticket.revision || owner.ticket.id !== ticket.id) reasons.push('the ticket is not the held one');
    if (reasons.length) return { valid: false, reasons };
    const now = host.keys();
    if (host.draws() !== ticket.draw) reasons.push(`the figure drew ${host.draws() - ticket.draw} more time(s) while it was photographed${askedSince(owner?.askedAt, host.asked?.())}`);
    if (now.modelKey !== ticket.modelKey) reasons.push('the model moved');
    if (now.renderKey !== ticket.renderKey) reasons.push('the camera, size or look changed');
    if (now.layoutKey !== ticket.layoutKey) reasons.push('the cards or the window moved');
    if (now.actualView !== ticket.actualView) reasons.push('the view changed');
    if (now.actualPreset !== ticket.actualPreset) reasons.push('the patient changed');
    return { valid: reasons.length === 0, reasons };
  }

  function release(ticket: Ticket): void {
    if (owner && owner.revision === ticket.revision) { const o = owner; owner = null; end(o); }
  }

  const stats = (): Stats => ({ ...stat, phases: { ...stat.phases }, draws: host.draws(), ...(host.laps ? { laps: host.laps() } : {}) });
  return { prepare, again, act, verify, release, stats, facts: () => host.facts(), get busy(): boolean { return owner !== null; }, PHASES };
}
export type Coordinator = ReturnType<typeof createCoordinator>;
