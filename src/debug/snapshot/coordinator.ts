// The snapshot coordinator: one request owns the page until the runner lets its ticket go (docs/snapshot.md). A small state machine over a `Host` (host.ts is the app's;
// a Node test hands in one made of controlled promises). It walks the phases in order (reset, model, ui, settle, commit), never skips a wait, and hands back a Ticket only
// when the state it was asked for is on the screen and a completed draw belongs to it. Pure of the page, so a late answer from an old request finds the request gone.
import { PHASES, SnapshotError, type Facts, type SnapPhase, type Stats, type Target, type Ticket, type Verdict } from './types.ts';

/** What the coordinator hands each phase: is this request still the live one, and a way to put a cleanup on its end (a listener, a timer). */
export interface Req {
  readonly revision: number;
  live(): boolean;
  onEnd(fn: () => void): void;
}
export interface Keys { renderKey: string; modelKey: string; layoutKey: string; actualView: Ticket['actualView']; actualPreset: string }

export interface Host {
  /** monotonic milliseconds (the page's own clock: performance.now) */
  now(): number;
  /** an in-app deadline on the real clock (clock.afterReal): calls `fn` once after `ms`; returns the canceller */
  after(ms: number, fn: () => void): () => void;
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
  keys(): Keys;
  facts(): Facts;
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
  let owner: { ticket: Ticket | null; ends: (() => void)[]; revision: number } | null = null;
  const stat: Stats = { draws: 0, phases: {}, revision: 0, busyRejects: 0 };

  const end = (o: NonNullable<typeof owner>) => { for (const f of o.ends.splice(0)) { try { f(); } catch { /* a cleanup that throws never keeps the page held */ } } };

  /** Runs one phase with its own deadline. A step that finishes after the deadline finds its request gone (`live()` false) and changes nothing. */
  async function phase<T>(name: SnapPhase, o: NonNullable<typeof owner>, run: () => Promise<T>): Promise<T> {
    const t0 = host.now();
    let cancel = (): void => {};
    const timeout = new Promise<never>((_, no) => { cancel = host.after(limits.phaseMs[name], () => { no(new SnapshotError('timeout', name, `${name} took longer than ${limits.phaseMs[name]} ms`)); }); });
    try { return await Promise.race([run(), timeout]); }
    finally { cancel(); stat.phases[name] = Math.round((host.now() - t0) * 10) / 10; }
  }

  async function prepare(target: Target): Promise<Ticket> {
    if (owner) { stat.busyRejects++; throw new SnapshotError('busy', 'busy', `the page is held by request ${owner.revision}; release its ticket first`); }
    const me = { ticket: null as Ticket | null, ends: [] as (() => void)[], revision: ++revision };
    owner = me; stat.revision = me.revision; stat.phases = {};
    const req: Req = { revision: me.revision, live: () => owner === me, onEnd: (f) => { me.ends.push(f); } };
    try {
      await phase('reset', me, () => host.reset(target, req));
      await phase('model', me, () => host.model(target, req));
      await phase('ui', me, () => host.ui(target, req));
      let why = '', converged = false;
      for (let pass = 0; pass < limits.passes && !converged; pass++) {
        why = await phase('settle', me, () => host.settle(target, req));
        if (why) throw new SnapshotError('not-still', 'settle', `the page was still moving: ${why}`);
        await phase('commit', me, () => host.commit(target, req));
        // (a late label, a font or a panel that moved the room draws again: the ticket would be of a picture that is already gone)
        converged = !(await phase('commit', me, () => host.quiet(req)));
      }
      if (!converged) throw new SnapshotError('not-converged', 'commit', `the figure kept drawing after ${limits.passes} passes`);
      if (!req.live()) throw new SnapshotError('cancelled', 'commit', 'the request was replaced');
      const k = host.keys();
      const ticket: Ticket = { id: target.id, revision: me.revision, draw: host.draws(), ...k };
      if (k.actualView !== target.view) throw new SnapshotError('wrong-view', 'commit', `asked for ${target.view}, the page shows ${k.actualView}`);
      if (k.actualPreset !== target.preset) throw new SnapshotError('wrong-patient', 'commit', `asked for ${target.preset}, the page shows ${k.actualPreset}`);
      me.ticket = ticket; stat.draws = host.draws();
      return ticket;
    } catch (e) {
      // a failed or timed-out request lets go of the page and of everything it listened to; whatever it was waiting for is cancelled by `live()` going false
      owner = null; end(me); stat.draws = host.draws();
      throw e instanceof SnapshotError ? e : new SnapshotError('failed', 'commit', String((e as Error)?.message ?? e));
    }
  }

  function verify(ticket: Ticket): Verdict {
    const reasons: string[] = [];
    if (!owner || owner.ticket === null) reasons.push('no ticket is held');
    else if (owner.ticket.revision !== ticket.revision || owner.ticket.id !== ticket.id) reasons.push('the ticket is not the held one');
    if (reasons.length) return { valid: false, reasons };
    const now = host.keys();
    if (host.draws() !== ticket.draw) reasons.push(`the figure drew ${host.draws() - ticket.draw} more time(s) while it was photographed`);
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

  return { prepare, verify, release, stats: (): Stats => ({ ...stat, phases: { ...stat.phases }, draws: host.draws() }), facts: () => host.facts(), get busy(): boolean { return owner !== null; }, PHASES };
}
export type Coordinator = ReturnType<typeof createCoordinator>;
