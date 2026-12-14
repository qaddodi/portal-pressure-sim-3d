// The one pressure monitor as a chart frame: the 2D app's own monitor.js (copied, ir/copied/monitor.copied.js) drawn on a recording context (ctx-frame.ts). Every measurement of the
// IR pane draws on it (the HVPG catheter, the PPG by IR, the PPG through a TIPS); a script says what the tip reads when (hvpg-script.copied.js HVPG_SCRIPT, reading-scripts.copied.js).
import type { Frame } from '../../charts/scene.ts';
import { FrameCtx } from './ctx-frame.ts';
import { drawMonitor, monitorAxisX } from './copied/monitor.copied.js';

/** What a monitor is handed (monitor.js drawMonitor st): the phase ('idle' no tip yet, 'enter' on its way, 'abort', 'run'), the script's clock t (ms), the readings, the model's beat and breath. */
export interface MonitorState { ph: 'idle' | 'enter' | 'abort' | 'run'; t: number; v: Record<string, number> | null; running: boolean; wave: unknown; probing: boolean; paper?: boolean }
/** A monitor's keep: the tape it records its trace on (monitor.js keys it by this object, one per monitor's life). */
export type MonitorKey = object;

/** One frame of the monitor in a w × h box. */
export function monitorFrame(key: MonitorKey, script: unknown, st: MonitorState, w: number, h: number, label: string): Frame {
  const fc = new FrameCtx(w, h);
  (drawMonitor as (cv: unknown, g: unknown, S: unknown, st: unknown) => void)(key, fc, script, st);
  return fc.frame(label);
}

/** The monitor's y axis for a monitor w px wide (x in its own px): where every gridline begins and its header's words start, and where a slide card's header stands (Monitor.tsx). */
export function monitorAxis(w: number): number {
  return (monitorAxisX as (ctx: unknown, w: number) => number)(new FrameCtx(w, 100), w);
}

/** The padding-left (CSS px) that puts a slide card's header words on its monitor's y axis, or null when they already stand on it or right of it (a centred title).
 *  boxLeft, boxWidth: the monitor's drawn box on screen; w: the width it is drawn at (its own px); textLeft: where the header's leftmost word starts on screen; z: the header's own zoom
 *  (screen px per its CSS px); padNow: its padding-left from the stylesheet. */
export function headPad(boxLeft: number, boxWidth: number, w: number, textLeft: number, z: number, padNow: number): number | null {
  const shift = boxLeft + monitorAxis(w) * (boxWidth / w) - textLeft;
  return Number.isFinite(shift) && shift > 0.25 ? padNow + shift / (z > 0 ? z : 1) : null;
}
