// ?perf's Bench: times the figure on this device with each fixed per-frame cost taken off in turn (the glass blur, the post pass with its MSAA target, the canvas's
// pixel ratio), the figure turning and redrawn every display tick as in a drag. One paste answers what a software GPU cannot: what Safari's chip and compositor spend (19 Dec).
import { clock } from '../../clock/frame.ts';
import { CYCLE_MS } from '../../clock/gpu-meter.ts';
import { useSettings, type Settings } from '../../state/settings.ts';
import { LITE_FRAME_MS } from '../../state/lite.ts';
import { cel } from '../../scene/api.ts';

interface Step { name: string; patch: Partial<Settings>; post: 'msaa' | 'off'; floor?: number }
const HELD_MS = 33;
const held = (when: string): Step => ({ name: `held at 30 a second, ${when}`, patch: {}, post: 'msaa', floor: HELD_MS });
const asSet: Step = { name: 'as set', patch: {}, post: 'msaa' };
// The held run first, while the phone is at its coolest: does it stay steady where the free run slows? Then each cost off in turn, "as set" between, so a slowing phone
// is told from the step's own effect.
export const STEPS: readonly Step[] = [
  held('first 10 s'), held('next 10 s'), held('last 10 s'),
  asSet,
  { name: 'blur off', patch: { blur: false }, post: 'msaa' },
  asSet,
  { name: 'post pass off (no MSAA target, no glow)', patch: {}, post: 'off' },
  asSet,
  { name: 'canvas 1x', patch: { figureDetail: 0 }, post: 'msaa' },
  asSet,
];
/** Each step settles this long, then is measured a whole cycle of the chip meter (ms): a shorter step could fall in its rest and read no chip time. */
export const SETTLE_MS = 1500, MEASURE_MS = CYCLE_MS;
/** The turn's angle at `s` seconds (radians): always past the coarse organs' tilt limit (organs/lod.ts), so a step draws what a hand's turn draws. */
export const swayAt = (s: number): number => 0.36 + 0.07 * Math.sin(2 * s);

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
  const was = cel.rig.orbitAngle, turn = clock.on('camera', (f) => { cel.rig.setOrbit(swayAt(f.time / 1000)); }, -1, { name: 'bench turn' });
  // (two minutes with no touch: the screen is asked to stay on, or the phone locks part way)
  const awake = navigator.wakeLock?.request('screen').catch(() => null);
  const ownFloor = () => (useSettings.getState().lite ? LITE_FRAME_MS : 0);
  let i = 0;
  const finish = () => {
    useSettings.getState().setUnsaved(keep); cel.post.setMode('msaa'); clock.setFrameFloor(ownFloor()); turn(); cel.rig.setOrbit(was);
    hold.release(); void awake?.then((l) => l?.release()); running = false; done();
  };
  const next = () => {
    const s = STEPS[i];
    if (!s) { finish(); return; }
    useSettings.getState().setUnsaved({ ...keep, ...s.patch }); cel.post.setMode(s.post); clock.setFrameFloor(s.floor ?? ownFloor());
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
  return `\nbench (each step ${MEASURE_MS / 1000} s, the figure turning, redrawn every tick${running ? ', running' : ''}):\n${lines.join('\n')}`;
};
