import { useEffect, useRef, useState } from 'react';
import { FluidCard } from '../../charts/fluid/FluidCard.tsx';
import { FluidLook } from '../../charts/fluid/data.ts';
import { latest, onFrame, useEngine } from '../../../engine/index.ts';
import { clock } from '../../../clock/frame.ts';
import { paramsNow } from '../frame.ts';

/** The card on a live patient (the Tests card's Ascites pane): the day card with its forces, at the numbers the engine holds, on every engine frame while its view is on (Mohammad, 10 Dec 2026:
 *  "why can't it update like in real time"). A frame costs a read of the model and one easing of the forces (ForcesAverage, 3 s: the breath's middle, not its moment); the card is built again, and
 *  its numbers written, only on the frame where a number it prints changes (`settledKey`, the precision it prints at). Built, the numbers are tabular figures written in place
 *  (fluidFrame `live`; measure.ts already sets every digit one width), with no blend and no roll between builds: nothing reflows, nothing restarts. Out of sight, nothing runs.
 *  (The card built on every frame, its numbers rolling, had its words drawn 5 to 10 ms of every frame, restarted its glide each time, so the numbers flickered,
 *  and held the clock: his ?perf readout.) */
export function FluidLive({ on = true }: { on?: boolean }) {
  const look = useRef<FluidLook | null>(null);
  look.current ??= new FluidLook();
  const c = look.current;
  const read = () => c.look(latest.frame, paramsNow(), clock.now());
  const [inputs, setInputs] = useState(() => read());
  // (Fluid balance coming into view: the card stays mounted, so its numbers are those of the last frame it looked at, and an effect writes the new ones only after the paint. On the render where
  //  `on` turns true the numbers are read again, from the model as it is now, the easing started over, so not one frame shows the patient it showed before; 10 Dec 2026 re-audit B3c.)
  const wasOn = useRef(on);
  let shown = inputs;
  if (on && !wasOn.current) { c.restart(); shown = read() ?? c.last ?? inputs; }
  useEffect(() => { wasOn.current = on; if (on && c.last) setInputs(c.last); }, [on]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (every frame the engine makes, on or off: a new patient's frame must start the easing over even where the card looks at no frame between)
  useEffect(() => onFrame((f) => c.note(f)), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const frames = useEngine((s) => (on ? s.frames : 0));
  useEffect(() => { if (!on) return; const n = read(); if (n) setInputs(n); }, [frames, on]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <FluidCard inputs={shown} params={paramsNow()} window forces live />;
}
