// The days shown, glided: a window set by a word or a row eases to its new place (the clock's one easing primitive, Ease); a drag or a wheel sets it at once.
import { useEffect, useRef, useState } from 'react';
import { clock, DOM } from '../../clock/frame.ts';
import { easeArrive } from '../../clock/tween.ts';
import { Ease } from '../../clock/ease.ts';

export function useGlide(target: readonly [number, number], snap: boolean, ms = 300): [number, number] {
  // (made once: an Ease registers itself with the pop detector, so it is never built again on a render)
  const a = useRef<Ease | null>(null), b = useRef<Ease | null>(null);
  const ea = (a.current ??= new Ease(target[0], 'bigtime-a', undefined, undefined, DOM)), eb = (b.current ??= new Ease(target[1], 'bigtime-b', undefined, undefined, DOM));
  const [v, setV] = useState<[number, number]>([target[0], target[1]]);
  useEffect(() => {
    const A = ea, B = eb;
    // (a drag or a wheel: the window follows the hand, not a pop)
    if (snap) { A.snap(target[0], true); B.snap(target[1], true); setV([target[0], target[1]]); return; }
    A.to(target[0], { ms, curve: easeArrive }); B.to(target[1], { ms, curve: easeArrive });
    const off = clock.on('tween', () => { setV([A.value, B.value]); if (!A.moving && !B.moving) off(); }, 5, { name: 'use-glide' });
    return off;
  }, [target[0], target[1], snap, ms]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { a.current?.dispose(); b.current?.dispose(); }, []);
  return v;
}
