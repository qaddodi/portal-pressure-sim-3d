// The earlier line's fade on a live card (rec 83): ONE source for every chart that draws the patient before your last change (the Pressure card's dotted Before line, the Pressure and
// flow plane's Before stop). The opacity at a moment comes from widgets/last-change.ts (eased in, held a few seconds, eased out); here is only what a chart needs to draw it: whether it
// is moving now, and frames asked for while it moves and again at each moment it starts to move (the hold between asks for none).
import { useEffect } from 'react';
import { clock } from '../../clock/frame.ts';

/** The earlier line's fade: its opacity at a moment (page ms), and the moments it starts to ease (in, out). */
export interface BeforeFade { a(now: number): number; wakes: readonly number[] }

/** Whether the fade is moving at `now` (the next frame's opacity differs). */
export const fadeMoving = (f: BeforeFade | null | undefined, now: number): boolean => !!f && Math.abs(f.a(now + 34) - f.a(now)) > 1e-4;

/** Ask the chart for frames (`kick`: its own draw loop, which keeps going while `fadeMoving`) when the fade arrives and at each moment it starts to ease. */
export function useBeforeFade(fade: BeforeFade | null | undefined, kick: () => void): void {
  useEffect(() => {
    if (!fade) return undefined;
    const now = clock.now();
    kick();
    const ids = fade.wakes.filter((t) => t > now).map((t) => clock.after(kick, t - now, 'chart:before-fade'));
    return () => { for (const id of ids) clock.cancel(id); };
  }, [fade]);  // eslint-disable-line react-hooks/exhaustive-deps
}
