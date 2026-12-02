// Taking a patient switch or Restart back (review F-25). Another patient and Restart both start the session over (History, the clock, every change), which is the one thing in the
// app that cannot be taken back. This is the rule, kept apart from the stores so a test drives it in Node: the session a switch would lose is kept before the switch, a note with an
// Undo button follows it, and Undo (the button, or the Undo key once there is nothing newer to undo) puts the kept session back, once.
//   - the first switch of a quick burst keeps the session; the taps after it share that one (the model is mid-switch by then, there is nothing of the
//     learner's in it); the burst lasts while a switch is open
//   - a session with nothing of the learner's in it (no change, no jump, no event, the clock at its start) is not kept: the switch loses nothing, and no note is added to what was silent
//   - a failed or replaced load keeps nothing; a session is put back once (Undo does not toggle between two sessions)
export interface KeepHost<K> {
  /** everything the switch would lose, as it stands now, or null when it cannot be taken */
  capture(): Promise<K | null>;
  /** is there anything of the learner's in it (a change, a jump, an event, days past) */
  worth(k: K): boolean;
  /** put it back (the model, the settings, History, the days) */
  put(k: K): void | Promise<void>;
  /** a note at the foot; `action` is the one button it may carry */
  say(text: string, action?: { label: string; run(): void }): void;
  /** can a kept session be put back now (not in a talk or a case, which are not the learner's own session) */
  usable?(): boolean;
  /** a session was kept, or put back, or let go (the Undo control reads it) */
  changed?(): void;
}

/** What the note says when the session is kept, and what it says (or nothing) when there was nothing to keep. */
export interface KeepWords { kept: string; plain: string | null }

export class SwitchKeep<K> {
  private slot: K | null = null;
  private burst: Promise<K | null> | null = null;
  /** switches begun and not yet landed, failed or replaced: the burst lasts while there is one */
  private open = 0;
  private host: KeepHost<K>;
  private label: string;
  private back: (k: K) => string;
  /** the label of the button; `back` is what the note says once the session is back */
  constructor(host: KeepHost<K>, label: string, back: (k: K) => string) { this.host = host; this.label = label; this.back = back; }

  /** A switch begins: the session it would lose, kept (the first of a burst takes it, the rest share it). */
  begin(): Promise<K | null> {
    this.open++;
    this.burst ??= this.host.capture().catch(() => null);
    return this.burst;
  }
  /** One begun switch is over (landed, failed or replaced): the burst ends with the last of them. */
  private settle(): void { if (--this.open <= 0) { this.open = 0; this.burst = null; } }
  /** The switch landed: the kept session is the one Undo brings back, and the note says so. */
  landed(kept: K | null, words: KeepWords): void {
    this.settle();
    if (kept && this.host.worth(kept)) {
      this.slot = kept;
      this.host.changed?.();
      this.host.say(words.kept, { label: this.label, run: () => { void this.undo(); } });
    } else {
      // (a switch that kept nothing is the newest: an older kept session is not the one before it any more)
      this.drop();
      if (words.plain) this.host.say(words.plain);
    }
  }
  /** The switch failed: nothing was lost. */
  ended(): void { this.settle(); }
  /** Another switch was asked for meanwhile and will say its own note. */
  replaced(): void { this.settle(); }
  /** Is there a session to bring back. */
  has(): boolean { return this.slot !== null && (this.host.usable?.() ?? true); }
  /** Put the kept session back, once. False when none is kept. */
  async undo(): Promise<boolean> {
    const k = this.slot;
    if (!k || !(this.host.usable?.() ?? true)) return false;
    this.slot = null;
    this.host.changed?.();
    await this.host.put(k);
    this.host.say(this.back(k));
    return true;
  }
  /** Let the kept session go (the learner went on from it for good: another source of patients took over, a case began). */
  drop(): void { if (this.slot) { this.slot = null; this.host.changed?.(); } }
}
