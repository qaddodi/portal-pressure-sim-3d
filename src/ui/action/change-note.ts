// The note at the foot after a change (mock A, 25 Dec): what changed, with Undo. Free play only; a talk tells its own changes.
import { onParamsChange, type Params } from './params.ts';
import { activeInterventions } from './changes.ts';
import { removedLabel } from '../timeline/removed-label.ts';
import { useShell } from '../shell/store.ts';
import { runFeature } from '../shell/features.ts';
import { talkOn } from '../../state/deck.ts';
import { clock, type TimerId } from '../../clock/frame.ts';

/** The note's one button: back one change, as the play bar's Undo does. */
export const undoOffer = (): { label: string; run: () => void } => ({ label: 'Undo', run: () => { runFeature('undo', 'Undo'); } });

/** Drugs and the two standing orders are started and stopped; everything else is named as History names it. */
const STARTED = (key: string): boolean => key.startsWith('drug:') || key === 'diuretics' || key === 'anticoag';
/** What a change from `prev` to `next` is called (two at most), or `fallback` where the changes list names none of it. Pure. */
export function changeWords(prev: Params, next: Params, fallback: string): string {
  const before = new Map(activeInterventions(prev).map((c) => [c.key, c.label])), after = new Map(activeInterventions(next).map((c) => [c.key, c.label]));
  const parts: string[] = [];
  for (const [k, l] of after) if (before.get(k) !== l) parts.push(STARTED(k) && !before.has(k) ? `${l} started` : l);
  for (const [k, l] of before) if (!after.has(k)) parts.push(STARTED(k) ? `${l} stopped` : removedLabel(k, l));
  return parts.length ? parts.slice(0, 2).join(' · ') : fallback;
}

/** A slider drag is one note: it speaks once the drag rests. */
const REST_MS = 300;
export function startChangeNotes(): () => void {
  let from: Params | null = null, timer: TimerId | null = null;
  const stop = (): void => { if (timer !== null) clock.cancel(timer); timer = null; from = null; };
  const off = onParamsChange(({ label, history, prev, next }) => {
    if (!history || !prev || !next || talkOn()) return;
    const had = useShell.getState().toast?.id;
    from ??= prev;
    const first = from;
    // (after the press's own code: a procedure says its own words in the same press, and they stay, with Undo)
    queueMicrotask(() => {
      const t = useShell.getState().toast;
      if (t && t.id !== had && t.tone === 'info' && !t.action) { stop(); useShell.getState().say(t.text, 'info', undoOffer()); return; }
      if (from !== first) return;
      if (timer !== null) clock.cancel(timer);
      timer = clock.after(() => {
        stop();
        const words = changeWords(first, next, label);
        if (words) useShell.getState().say(words, 'info', undoOffer());
      }, REST_MS);
    });
  });
  return () => { off(); stop(); };
}
