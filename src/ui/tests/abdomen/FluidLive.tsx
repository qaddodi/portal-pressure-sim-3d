import { useEffect, useRef, useState } from 'react';
import { FluidCard } from '../../charts/fluid/FluidCard.tsx';
import { ForcesAverage, fluidInputs, settledKey } from '../../charts/fluid/data.ts';
import { latest } from '../../../engine/index.ts';
import { clock } from '../../../clock/frame.ts';
import { paramsNow } from '../frame.ts';

/** How often the live card looks at the model (ms). The model's numbers swing with each breath; the card eases them (ForcesAverage) and is built again only when a number it prints changes. */
export const LIVE_LOOK_MS = 1000;

/** The card on a live patient (the Tests card's Ascites pane): the day card with its forces, at the numbers the engine holds, settled. It looks at the model once a second while `on` (never when
 *  the view is out of sight), eases the forces, and hands the card new numbers only when one it prints has changed: so the card is not built on every engine frame, and an idle patient costs nothing.
 *  (A card built on every frame had its words drawn 5 to 10 ms of every frame, restarted its glide each time, so the numbers flickered, and held the clock:
 *  Mohammad, 10 Dec 2026, his ?perf readout.) */
export function FluidLive({ on = true }: { on?: boolean }) {
  const avg = useRef(new ForcesAverage());
  const key = useRef('');
  const look = () => {
    const raw = fluidInputs(null, latest.frame, paramsNow());
    const F = raw.forces ? avg.current.next(raw.forces, clock.now()) : null, k = settledKey(raw.f, F, paramsNow());
    return k === key.current ? null : (key.current = k, { f: raw.f, forces: F });
  };
  const [inputs, setInputs] = useState(() => look());
  useEffect(() => {
    if (!on) return;
    const tick = () => { const n = look(); if (n) setInputs(n); };
    tick();
    const id = clock.every(tick, LIVE_LOOK_MS, 'fluid-live');
    return () => clock.cancel(id);
  }, [on]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <FluidCard inputs={inputs} params={paramsNow()} window forces />;
}
