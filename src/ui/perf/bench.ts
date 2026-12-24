// ?perf's Bench: which part of a figure frame costs this device most. The figure turns, redrawn every display tick, while one thing at a time is taken off between two runs as set:
// edge smoothing (the 4x samples, twice), pixels and triangles; one step only makes the drawing surface again, so a phone that changes pace is told from the step.
import { clock } from '../../clock/frame.ts';
import { CYCLE_MS } from '../../clock/gpu-meter.ts';
import { useSettings, type Settings } from '../../state/settings.ts';
import { cel } from '../../scene/api.ts';
import { lodHold } from '../../scene/organs/lod.ts';

interface Step { name: string; say: string; patch?: Partial<Settings>; unsampled?: true; lod?: 1; fresh?: true; settle?: number }
/** Each step settles this long, then is measured a whole cycle of the chip meter (ms): a shorter step could fall in its rest and read no chip time. */
export const SETTLE_MS = 1500, MEASURE_MS = CYCLE_MS;
/** The first step's settle: long enough that a cool phone has begun to slow, or every step would run at the display's full rate and read alike. */
export const WARM_MS = 25_000;
const asSet: Step = { name: 'as set', say: 'as set' };
const smoothing: Step = { name: 'edge smoothing off (no 4x samples)', say: 'no edge smoothing', unsampled: true };
export const STEPS: readonly Step[] = [
  { name: 'warm-up, as set', say: 'warming up', settle: WARM_MS },
  asSet,
  smoothing,
  asSet,
  { name: 'new drawing surface, smoothing as set', say: 'new drawing surface', fresh: true },
  asSet,
  { ...smoothing, name: `${smoothing.name}, again` },
  asSet,
  { name: 'canvas 1x (fewer pixels)', say: 'fewer pixels', patch: { figureDetail: 0 } },
  asSet,
  { name: 'lighter organ shapes (fewer triangles)', say: 'fewer triangles', lod: 1 },
  asSet,
];
/** The turn's angle at `s` seconds (radians): always past the coarse organs' tilt limit (organs/lod.ts), so a step draws what a hand's turn draws. */
export const swayAt = (s: number): number => 0.36 + 0.07 * Math.sin(2 * s);

/** The whole run, end to end. */
export const BENCH_MS = STEPS.reduce((n, s) => n + (s.settle ?? SETTLE_MS) + MEASURE_MS, 0);
const mmss = (ms: number): string => { const s = Math.max(1, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Where a run is, for the panel and for a text copied part way. */
export const stepLine = (i: number, leftMs: number): string => `step ${i + 1} of ${STEPS.length}, ${STEPS[i]!.say}, ${mmss(leftMs)} left`;

const lines: string[] = [], rates: number[] = [];
let running = false, at = 0, began = 0;
const leftMs = (): number => BENCH_MS - (clock.now() - began);
export const benchRunning = (): boolean => running;
/** The panel's line about the Bench: where it is, that it has finished, or nothing before the first run. */
export const benchStatus = (): string => (running ? `Bench running: ${stepLine(at, leftMs())}. Wait, then Copy.` : lines.length ? 'Bench finished. Tap Copy.' : '');

/** A step's line: its average frame rate (counted, not the median gap's, which jumps by whole display ticks), the chip's median and triangles from ?perf's text, */
/** and `drawn`, the size and samples the figure was drawn at, so each line shows its step took effect. */
export function readStep(text: string, fps: number, drawn = ''): string {
  const chip = /timed by a fence[^:]*: \d+ frames, median ([\d.]+) ms/.exec(text), tris = /(\d+) triangles/.exec(text);
  return `${fps.toFixed(1)} fps on average, chip ${chip ? `${chip[1]} ms` : 'not read'}${tris ? `, ${tris[1]} triangles` : ''}${drawn ? `, ${drawn}` : ''}`;
}
/** A rate this high is the display's own: the phone was not held back, and nothing taken off can show. */
const FULL_FPS = 55;
/** What each step that took something off gained over the mean of the two runs as set around it. */
export function verdicts(fps: readonly number[]): string[] {
  return STEPS.flatMap((s, i) => {
    const a = fps[i - 1], x = fps[i], b = fps[i + 1];
    if (!(s.patch || s.unsampled || s.lod || s.fresh) || a === undefined || x === undefined || b === undefined) return [];
    const base = (a + b) / 2;
    if (base >= FULL_FPS) return [`  ${s.name}: the phone ran at full speed around it, so this says nothing`];
    const gain = Math.round((x / base - 1) * 100), unsure = Math.abs(a - b) > 0.25 * base ? ' (its speed moved a lot around this step: unsure)' : '';
    return [`  ${s.name}: ${gain >= 0 ? '+' : ''}${gain}%${x >= FULL_FPS ? ' or more' : ''} frames a second${unsure}`];
  });
}

/** Runs the steps one after another; `read` is ?perf's text, `reset` its Reset. The person's own settings are put back at the end. */
export function runBench(read: () => string, reset: () => void, done: () => void): void {
  if (running) return;
  running = true; lines.length = 0; rates.length = 0; at = 0; began = clock.now();
  const own = useSettings.getState(), keep = { blur: own.blur, figureDetail: own.figureDetail }, hold = clock.hold('bench');
  const was = cel.rig.orbitAngle, turn = clock.on('camera', (f) => { cel.rig.setOrbit(swayAt(f.time / 1000)); }, -1, { name: 'bench turn' });
  // (two minutes with no touch: the screen is asked to stay on, or the phone locks part way)
  const awake = navigator.wakeLock?.request('screen').catch(() => null);
  const finish = () => {
    useSettings.getState().setUnsaved(keep); cel.post.unsampled = false; lodHold.level = null; turn(); cel.rig.setOrbit(was);
    hold.release(); void awake?.then((l) => l?.release()); running = false; done();
  };
  const next = () => {
    const s = STEPS[at];
    if (!s) { finish(); return; }
    useSettings.getState().setUnsaved({ ...keep, ...s.patch }); cel.post.unsampled = !!s.unsampled; lodHold.level = s.lod ?? null; if (s.fresh) cel.post.renew();
    clock.after(() => {
      reset();
      clock.after(() => {
        const fps = (clock.stats().figureDraws ?? 0) / (MEASURE_MS / 1000);
        const d = cel.post.describe();
        rates.push(fps); lines.push(`  ${s.name}: ${readStep(read(), fps, `${d.width}x${d.height} ${d.samples || 1} sample${d.samples > 1 ? 's' : ''}`)}`); at++; next(); done();
      }, MEASURE_MS, 'bench');
    }, s.settle ?? SETTLE_MS, 'bench');
  };
  next();
}

/** The bench's lines for the pasted text, empty until it has run; a text copied part way says so first. */
export const benchText = (): string => {
  if (!running && !lines.length) return '';
  const head = running ? `bench NOT FINISHED (${stepLine(at, leftMs())})` : `bench finished (each step ${MEASURE_MS / 1000} s, the figure turning, redrawn every tick)`;
  return `\n${head}:\n${[...lines, ...verdicts(rates)].join('\n')}`;
};
