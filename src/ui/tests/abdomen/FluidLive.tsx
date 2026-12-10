import { useEffect, useRef, useState } from 'react';
import { FluidCard } from '../../charts/fluid/FluidCard.tsx';
import { ForcesAverage, fluidInputs, settledKey } from '../../charts/fluid/data.ts';
import { latest, useEngine } from '../../../engine/index.ts';
import { clock } from '../../../clock/frame.ts';
import { paramsNow } from '../frame.ts';

/** The card on a live patient (the Tests card's Ascites pane): the day card with its forces, at the numbers the engine holds, on every engine frame while its view is on (Mohammad, 10 Dec 2026:
 *  "why can't it update like in real time"). A frame costs a read of the model and one easing of the forces (ForcesAverage, 3 s: the breath's middle, not its moment); the card is built again, and
 *  its numbers written, only on the frame where a number it prints changes (`settledKey`, the precision it prints at). Built, the numbers are tabular figures written in place
 *  (fluidFrame `live`; measure.ts already sets every digit one width), with no blend and no roll between builds: nothing reflows, nothing restarts. Out of sight, nothing runs.
 *  (The card built on every frame, its numbers rolling, had its words drawn 5 to 10 ms of every frame, restarted its glide each time, so the numbers flickered,
 *  and held the clock: his ?perf readout.) */
export function FluidLive({ on = true }: { on?: boolean }) {
  const avg = useRef(new ForcesAverage());
  const key = useRef('');
  const look = () => {
    const raw = fluidInputs(null, latest.frame, paramsNow());
    const F = raw.forces ? avg.current.next(raw.forces, clock.now()) : null, k = settledKey(raw.f, F, paramsNow());
    return k === key.current ? null : (key.current = k, { f: raw.f, forces: F });
  };
  const [inputs, setInputs] = useState(() => look());
  const frames = useEngine((s) => (on ? s.frames : 0));
  useEffect(() => { if (!on) return; const n = look(); if (n) setInputs(n); }, [frames, on]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <FluidCard inputs={inputs} params={paramsNow()} window forces live />;
}
