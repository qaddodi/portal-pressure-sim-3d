// ?perf's Bench: times the figure on this device with each fixed per-frame cost taken off in turn (the glass blur, the post pass with its MSAA target, the canvas's
// pixel ratio), the figure redrawn every display tick as in a drag. One paste answers what a software GPU cannot: what Safari's chip and compositor spend (19 Dec).
import { clock } from '../../clock/frame.ts';
import { useSettings, type Settings } from '../../state/settings.ts';
import { cel } from '../../scene/api.ts';

interface Step { name: string; patch: Partial<Settings>; post: 'msaa' | 'off' }
const STEPS: readonly Step[] = [
  { name: 'as set', patch: {}, post: 'msaa' },
  { name: 'blur off', patch: { blur: false }, post: 'msaa' },
  { name: 'post pass off (no MSAA target, no glow)', patch: {}, post: 'off' },
  { name: 'canvas 1x', patch: { figureDetail: 0 }, post: 'msaa' },
  { name: 'all three off', patch: { blur: false, figureDetail: 0 }, post: 'off' },
  { name: 'as set again', patch: {}, post: 'msaa' },
];
/** Each step settles this long, then is measured this long (ms). */
export const SETTLE_MS = 1500, MEASURE_MS = 5000;

const lines: string[] = [];
let running = false;

/** The two numbers a step reports, read from the ?perf text it would paste: the moving frames' rate and gap, and the chip's median. */
export function readStep(text: string): string {
  const mv = /moving frames[^:]*: [^·]*·[^·]*?([\d.]+) fps \(frame to frame median ([\d.]+) ms/.exec(text);
  const chip = /timed by a fence[^:]*: \d+ frames, median ([\d.]+) ms/.exec(text);
  return `${mv ? `${mv[1]} fps, gap ${mv[2]} ms` : 'no moving frames'}, chip ${chip ? `${chip[1]} ms` : 'not read'}`;
}

/** Runs the steps one after another; `read` is ?perf's text, `reset` its Reset. The person's own settings are put back at the end. */
export function runBench(read: () => string, reset: () => void, done: () => void): void {
  if (running) return;
  running = true; lines.length = 0;
  const own = useSettings.getState(), keep = { blur: own.blur, figureDetail: own.figureDetail }, hold = clock.hold('bench');
  let i = 0;
  const finish = () => { useSettings.getState().setUnsaved(keep); cel.post.setMode('msaa'); hold.release(); running = false; done(); };
  const next = () => {
    const s = STEPS[i];
    if (!s) { finish(); return; }
    useSettings.getState().setUnsaved({ ...keep, ...s.patch }); cel.post.setMode(s.post);
    clock.after(() => {
      reset();
      clock.after(() => { lines.push(`  ${s.name}: ${readStep(read())}`); i++; done(); next(); }, MEASURE_MS, 'bench');
    }, SETTLE_MS, 'bench');
  };
  next();
}

/** The bench's lines for the pasted text, empty until it has run. */
export const benchText = (): string => {
  if (!lines.length) return running ? '\nbench: running' : '';
  return `\nbench (each step ${MEASURE_MS / 1000} s, the figure redrawn every tick${running ? ', running' : ''}):\n${lines.join('\n')}`;
};
