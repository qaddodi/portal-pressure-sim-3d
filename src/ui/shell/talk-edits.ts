// A talk link's saved settings go back on the slide the link was made on, and on no other (12 Dec 2026 outside review, H3). The settings wait for that slide to land (its camera still, its cards in);
// the learner may move on first. So the slide is named when the talk has opened it (the talk's own first position: the link's slide), the settings go on only if that slide is still the one on show
// when it lands, and they are dropped as soon as the learner leaves it, ends the talk or starts another. Pure (the page's probes are handed in), so a test walks it.
export interface EditsEnv {
  /** A talk is on show. */
  talkOn(): boolean;
  talkId(): string | null;
  /** The talk's stop list as it stands (a new array each time a talk sets its stops: how a start is told from the stops a talk left behind). */
  stops(): unknown;
  /** The slide on show, without its beat; empty while the talk has no stops yet. */
  slideKey(): string;
  /** The position on show has landed. */
  landed(): boolean;
  /** `fn` runs each time a position lands; the remover. */
  onLanded(fn: () => void): () => void;
  /** `fn` runs whenever the talk's position or stops change; the remover. */
  onChange(fn: () => void): () => void;
  after(fn: () => void, ms: number): unknown;
  cancel(h: unknown): void;
}
/** How long the settings wait for their slide before they are given up (a talk that never opens must not leave them waiting for some later one). */
export const EDITS_WAIT_MS = 30000;

/** Put `put` on the slide the talk opens on (the link's `wantTalk`, when it names one). Returns the canceller. `put` runs at most once. */
export function bindTalkEdits(env: EditsEnv, wantTalk: string | null, put: () => void): () => void {
  const stops0 = env.stops(), undo: (() => void)[] = [];
  let done = false, target = '';
  const finish = (): void => { if (done) return; done = true; for (const f of undo.splice(0)) f(); };
  const check = (): void => {
    if (done) return;
    if (!target) {
      // (the talk has not opened its slide yet: its first stops, from this start and not a talk before it, name the slide)
      if (!env.talkOn() || (wantTalk && env.talkId() !== wantTalk) || env.stops() === stops0) return;
      const k = env.slideKey();
      if (!k) return;
      target = k;
      if (env.landed()) { finish(); put(); return; }
      undo.push(env.onLanded(() => { if (done) return; const same = env.slideKey() === target && env.talkOn(); finish(); if (same) put(); }));
      return;
    }
    if (!env.talkOn() || env.slideKey() !== target) finish();   // (the learner moved on, or left, before the slide landed: these settings were for that slide)
  };
  undo.push(env.onChange(check));
  const t = env.after(finish, EDITS_WAIT_MS);
  undo.push(() => env.cancel(t));
  check();
  return finish;
}
