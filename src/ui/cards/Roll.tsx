import { useRef, useState, useLayoutEffect } from 'react';
import { easeWidth } from '../charts/fit.ts';

/** A number that rolls when its text changes (the old one goes up and out, the new one comes up from below; 400 ms; transform and opacity only).
 *  The first text appears without a roll. The box keeps the width of `reserve` (a reading's widest form), so the line never jitters; without one it takes the new text's width and
 *  eases there from the width it showed over the roll's time (easeWidth), so the words beside it glide instead of stepping, as a chart's words do (rec 74). */
export function Roll({ text, className, still = false, reserve, alts, after, fit = false }: { fit?: boolean; text: string; className?: string; still?: boolean; /** the text the box is as wide as (roll-reserve.ts): a reading's width is the same for every value it can take, so a tick never re-wraps its line */ reserve?: string; /** every text the reading can show (roll-reserve.ts altsOf): the box is as wide as the widest as it stands and the digits are proportional; without it the box holds `reserve` in tabular digits */ alts?: readonly string[]; /** the stop that follows the reading in the line (, . ; : or a closing bracket): set right after the digits INSIDE the box, so the box's spare width (the reserve is wider than a short value) falls after the stop, never between the number and its stop, and the stop can never wrap away from it */ after?: string }) {
  const [shown, setShown] = useState<{ cur: string; prev: string | null; n: number }>({ cur: text, prev: null, n: 0 });
  const mounted = useRef(false);
  const box = useRef<HTMLSpanElement>(null), wide = useRef(0);
  // (a box with no reserve eases to its new width with the roll; a reserve's width never changes)
  const sized = !reserve && !alts;
  useLayoutEffect(() => {
    if (!sized || !box.current) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    wide.current = easeWidth(box.current, wide.current, reduce);
  }, [sized, text]);
  useLayoutEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    // (`still`: a number that follows a running clock, a time-lapse's days, changes in place: a roll on every poll would never finish before the next)
    if (still) { setShown((s) => (s.cur === text && s.prev === null ? s : { cur: text, prev: null, n: s.n })); return; }
    setShown((s) => (s.cur === text ? s : { cur: text, prev: s.cur, n: s.n + 1 }));
  }, [text, still]);
  const latest = shown.cur === text ? shown : { ...shown, cur: text };
  return (
    <span ref={box} className={`dk-roll${className ? ` ${className}` : ''}`} data-fit={alts || fit ? '' : undefined}>
      {alts
        ? <span className="dk-roll-sizer dk-roll-alts" aria-hidden="true">{[...new Set([...alts, latest.cur])].map((a) => <span key={a}>{a}{after}</span>)}</span>
        : <span className="dk-roll-sizer" aria-hidden="true">{reserve ?? latest.cur}{after}</span>}
      {latest.prev !== null && <span key={`o${latest.n}`} className="dk-roll-out" aria-hidden="true" onAnimationEnd={() => setShown((s) => (s.n === latest.n ? { ...s, prev: null } : s))}>{latest.prev}{after && <span className="dk-roll-stop">{after}</span>}</span>}
      <span key={`i${latest.n}`} className={latest.n ? 'dk-roll-in' : 'dk-roll-now'}>{latest.cur}{after && <span className="dk-roll-stop">{after}</span>}</span>
    </span>
  );
}
