// The measurement card of a procedure slide (tool-reading.js): the one pressure monitor on the slide's measuring procedure (HVPG catheter, EUS-PPG, PPG by IR or through a TIPS),
// following the procedure's own clock as the figure plays it: before the tip is in the monitor waits, each reading is a live trace the clock records, and the numbers are the ones the figure's callouts print.
// Pure parts: reading-plan.ts. The clock is the scene's procedure player (`procedurePlaying()` in shared/procedure-state.ts, which the scene writes: kind and ms),
// the same one the IR pane's Watch row and the presenter's Play button start.
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clock, DOM } from '../../clock/frame.ts';
import { latest } from '../../engine/index.ts';
import { procedureDriven, procedurePlaying } from '../../shared/procedure-state.ts';
import { useProc } from '../deck/procs-state.ts';
import { Monitor, type MonSource } from '../tests/ir/Monitor.tsx';
import { ChartEnv } from '../charts/Chart.tsx';
import { monitorFrame, type MonitorState } from '../tests/ir/monitor.ts';
import { readingPlan, readingAt, readingMoving, standClocks, standOf, type Script } from './reading-plan.ts';
import { newWave, syncWave } from '../tests/kit/hvpg-clock.js';

type Rec = Record<string, unknown>;
/** A procedure time past every script's end, ms (a clock is held at its end: reading-scripts clockOf). */
const PAST_END = 1e9;
export function ReadingTool({ procedure, fp, of, slideKey }: { procedure: unknown; fp: Rec | null; of?: unknown; slideKey: string }) {
  const { script } = useMemo(() => readingPlan(procedure, of), [procedure, of]);
  const [n, setN] = useState(0);
  const fpRef = useRef(fp); fpRef.current = fp;
  // A held EUS monitor needs a fresh trace when the patient changes, even with the needle paused.
  const eusPin = script?.id === 'eus' ? fp : null;
  // (on paper, the lecture notes: the procedure played through, every reading taken, as the slide leaves it; each kind's clock past its end holds the script at its end: reading-scripts clockOf)
  const env = useContext(ChartEnv), paper = !!env?.print, at = env?.print?.step;
  const run = useMemo(() => {
    // (a step of the procedure on paper: the clocks exactly as the step's stop leaves them (the kinds before it played through, the ones after it not started); notes-charts.ts stepCharts)
    const tk: Record<string, number> = paper && script ? (at ? { ...at.clocks } : Object.fromEntries(script.kinds.map((k) => [k, PAST_END]))) : {};
    const key = {}, wave = newWave(), v: Record<string, number> = { a: NaN, b: NaN, g: NaN };
    const st: MonitorState = { ph: 'idle', t: 0, v, running: true, wave, probing: false, paper };
    let playing = false;
    const src: MonSource = {
      id: 'reading-tool', label: () => (script ? readingAt(script, tk, script.vals(fpRef.current, v)).words : 'Pressure tracing'),
      active: () => playing,
      frame(w, h) {
        if (!script) return monitorFrame(key, null, st, w, h, 'Pressure tracing');
        script.vals(fpRef.current, v);
        const r = readingAt(script, tk, v);
        st.ph = r.ph as MonitorState['ph']; st.t = r.t;
        if (st.ph === 'run' && !paper) syncWave(wave, latest.frame, st.t, clock.now());
        return monitorFrame(key, script, st, w, h, r.words);
      },
    };
    return { tk, src, set: (p: boolean) => { playing = p; } };
  }, [script, paper, at, eusPin]);
  // the procedure's clock: each frame the figure plays one of this script's kinds, its time is the card's; a first kind starting again sets the later ones back
  useEffect(() => {
    if (!script) return;
    for (const k of Object.keys(run.tk)) delete run.tk[k];
    let hold: { release(): void } | null = null, was = false, last = '';
    const read = () => {
      const p = procedurePlaying();
      const mine = !!p && script.kinds.includes(p.kind);
      if (mine) {
        if (p.kind === script.kinds[0]) for (let i = 1; i < script.kinds.length; i++) delete run.tk[script.kinds[i]!];
        run.tk[p.kind] = p.t;
      }
      // The clock is asked for only while the procedure MOVES: a step that has landed on its stop (the player keeps it, `playing` stays set, until Next or Back) draws nothing more, and a
      // hold kept there woke the whole page every frame at every stop of a measuring procedure (EUS-guided gradient, HVPG 9: four stops of 1.5 s waits in a capture, each "moving: reading-tool").
      // A run (the Play button) is always moving; a step is moving until its clock lands.
      const moving = readingMoving(mine, procedureDriven());
      if (moving) { if (!hold) hold = clock.hold('reading-tool', DOM); } else if (hold) { hold.release(); hold = null; }
      run.set(moving);
      if (was !== moving) { was = moving; setN((x) => x + 1); }   // (the drawn frame once more where the clock stops, and once at the start)
      const key = JSON.stringify(run.tk);
      if (!moving && key !== last) { last = key; setN((x) => x + 1); }
    };
    // (a card that opens on a step already at its stop gets no frame to read it in, so it reads once now)
    read();
    const off = clock.on('tween', read, 0, { name: 'ReadingTool' });
    return () => { off(); hold?.release(); };
  }, [script, run]);
  // the clocks follow where the slide's procedure stands, whichever way it was reached: a card kept or revived holds no earlier run, a slide landed done shows its readings
  const stand = useProc((p) => standOf(p, slideKey));
  useEffect(() => {
    if (!script || procedurePlaying() || !standClocks(run.tk, script.kinds, stand, PAST_END)) return;
    setN((x) => x + 1);
  }, [stand, script, run]);
  if (!script) return null;
  const deps = [n, script.id, eusPin];
  return <div className="pz-mon pz-reading dock-pane-host" data-instrument="reading"><Monitor src={run.src} h={170} deps={deps} className="chart-box hvpg-box" /></div>;
}
