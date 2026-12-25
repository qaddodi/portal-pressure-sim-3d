// ?perf on a device: a small readout of the clock (frame work times, the slowest frames and who asked for them) with Copy.
// Diagnostic only: it exists when the page address has ?perf, writes its own text twice a second, and is not part of any card.
import { clock } from '../../clock/frame.ts';
import { perfReport, perfStrip, type ModelStats } from './report.ts';
import { engine } from '../../engine/index.ts';
import { useSettings } from '../../state/settings.ts';
import { resolveLook } from '../../looks/looks.ts';
import { renderStats } from '../../clock/render-stats.ts';
import { cel } from '../../scene/api.ts';
import { spans } from '../../boot/spans.ts';
import { bootDigest } from '../../boot/digest.ts';
import { startBlockWatch } from '../../boot/longtasks.ts';
import { shaderFailureLine } from '../../scene/gl/shader-fail.ts';
import { stainTimingLines } from '../../scene/lobule/stain-timing.ts';
import { arrivalLines } from '../cards/arrival-timing.ts';
import { chartSurfaceStats } from '../charts/gl.ts';
import { createLedger } from '../../clock/ledger.ts';
import { gpuMeterStats, resetGpuMeter, startGpuMeter } from '../../clock/gpu-meter.ts';
import { calibrateNow, calibrationHistory, calibrationLine, calibrationMs, historyLine, startCalibration } from '../../clock/calibrate.ts';
import { stamps } from '../../boot/timeline.ts';
import { benchRunning, benchStatus, benchText, runBench } from './bench.ts';

// The text ?perf and Settings > Diagnostics > Show frame breakdown both show and Copy: one source, so the two never differ.
// what the figure is drawn with now: the canvas's pixel ratio against the screen's, and what takes the edges (post-aa.ts describe)
// and whether the frosted glass is drawn (Settings > Blur effect, html[data-noglass]): a paste must say it, so two runs with it on and off can be told apart (5 Dec: a paste asked for
// with the glass off could not show whether it was)
const glassWord = (): string => (document.documentElement.hasAttribute('data-noglass') ? 'glass: blur off' : 'glass: blur on');
const figureLine = (): string => {
  const d = cel.post.describe(), w = innerWidth || 1;
  if (!d.width) return `figure: no pass target yet · edges: ${d.aa} · ${glassWord()}`;
  return `figure: ${d.width}×${d.height} canvas = ${(d.width / w).toFixed(2)}x on a ${devicePixelRatio}x screen · edges: ${d.aa} · ${glassWord()}`;
};
// (the worker's own word: each read of the report asks again, at most every two seconds, and shows the last answer, since Copy cannot wait)
let model: ModelStats = {}, modelAsked = -Infinity;
const modelStats = (): ModelStats => {
  if (clock.nowReal() - modelAsked < 2000) return model;
  modelAsked = clock.nowReal();
  try { void engine().request({ type: 'perfStats' }).then((r) => { model = r as ModelStats; }, () => undefined); } catch { /* the engine has not started yet */ }
  return model;
};
export const perfText = (): string => perfReport(clock.stats(), {
  ua: navigator.userAgent,
  dpr: devicePixelRatio,
  size: `${innerWidth}×${innerHeight}`,
  look: resolveLook(useSettings.getState().look, matchMedia('(prefers-color-scheme: dark)').matches),
  hash: (import.meta.env.VITE_BUILD as string | undefined) ?? 'dev',
  shaders: shaderFailureLine(),
  gl: renderStats(),
  skin: cel.skinStats,
  charts: chartSurfaceStats(),
  scene: { moving: cel.movingSystems, ambientOnly: cel.ambientOnly, frames: cel.moverFrames, updates: cel.moverUpdates },
  figure: figureLine(),
  organMap: cel.organMapStats,
  organStill: cel.organStill.stats,
  stains: stainTimingLines(),
  cards: arrivalLines(),
  spans: spans(),
  boot: bootDigest(),
  ledger: clock.ledger ? { counted: clock.ledger.counted, overOwn: clock.ledger.overOwn, rows: clock.ledger.rows() } : null,
  chip: gpuMeterStats(),
  calibration: metering ? [calibrationLine(calibrationMs()), historyLine(calibrationHistory())].filter(Boolean).join('\n') : undefined,
  model: modelStats(),
}) + benchText();

// The meter (spike plan, 10 Dec, section E): every frame after the lift held to the frame budget, the chip's time by a fence, what a frame made on the chip, and the calibration number.
// Started by ?perf and by Settings > Diagnostics, never otherwise: until then the clock hands no frame to a ledger and the context is not wrapped.
let metering = false;
const lift = (): number | undefined => stamps().lift;
export function startMeter(): void {
  if (metering) return;
  metering = true;
  clock.setLedger(createLedger({ from: lift }));
  startGpuMeter({ from: lift, pageNow: () => clock.now(), view: () => cel.figureView, paced: () => clock.pacedFrame });
  startCalibration(() => clock.nowReal(), (run, ms) => { clock.every(run, ms, 'calibrate'); });
}
/** The report as Copy takes it: with the processor's speed read at that moment. */
export const perfCopy = (): string => { calibrateNow(() => clock.nowReal()); return perfText(); };
/** Reset: the clock's numbers, its ledger and the chip meter's. */
export const resetPerf = (): void => { clock.resetStats(); cel.resetMovers(); resetGpuMeter(); };

/** The report is on screen or may be copied (Settings > Diagnostics): the page's block timer runs, so a long gap can be told from a GPU wait. ?perf starts it too. */
export const watchForReport = (): boolean => { startMeter(); return startBlockWatch(); };

export function mountPerf(): void {
  if (!new URLSearchParams(location.search).has('perf')) return;
  startMeter();
  startBlockWatch();   // (no long-task observer on Safari: a late 4 ms timer names a block, with the marks the app left in it: clock/blocks.ts)
  // a compact strip by default (one line, inside the safe area, along the top so it never covers the controls or the figure's middle); the detail (the slow-frame list) is closed while timings are collected and opens
  // in a height-capped scroll view (release review #18)
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));top:calc(env(safe-area-inset-top,0px) + 4px);z-index:var(--z-perf);max-width:min(560px,calc(100vw - 16px));margin:0 auto;padding:4px 8px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font:11px/1.35 ui-monospace,Menlo,monospace;pointer-events:auto';
  const strip = document.createElement('div'); strip.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  // a red pill when the device's driver refused a shader (src/scene/gl/shader-guard.ts): a broken program looks plain and says so, it is not just missing
  const pill = document.createElement('div');
  pill.style.cssText = 'display:none;margin-bottom:6px;padding:2px 8px;border-radius:999px;background:#d32f2f;color:#fff;font-weight:700;width:fit-content';
  const pre = document.createElement('div'); pre.style.cssText = 'display:none;white-space:pre-wrap;max-height:min(40vh,320px);overflow:auto;margin-top:4px;-webkit-overflow-scrolling:touch';
  // (the Bench's own line, large enough to be read at arm's length: where it is, and when it has finished)
  const note = document.createElement('div'); note.style.cssText = 'display:none;margin-bottom:4px;padding:4px 8px;border-radius:6px;font-weight:700;font-size:13px;white-space:normal';
  let open = false, copied = false;
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;margin-top:4px';
  const mk = (label: string, fn: () => void) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'font:11px ui-monospace,Menlo,monospace;padding:2px 8px;border-radius:6px;border:1px solid #fff6;background:#fff2;color:#fff'; b.onclick = fn; row.append(b); };
  const text = perfText;
  // (no copy part way through a Bench: he pasted three unfinished ones, 24 Dec)
  mk('Copy', () => {
    if (benchRunning()) { tick(); return; }
    void navigator.clipboard?.writeText(perfCopy()).then(() => { copied = true; tick(); }, () => undefined);
  });
  mk('Reset', resetPerf);
  // (Bench: the figure timed with the blur, the post pass and the pixel ratio each taken off, bench.ts)
  mk('Bench', () => { copied = false; runBench(perfText, resetPerf, () => tick()); tick(); });
  mk('Detail', () => { open = !open; pre.style.display = open ? 'block' : 'none'; tick(); });
  mk('Hide', () => { box.style.display = 'none'; hidden = true; });
  box.append(pill, note, strip, pre, row);
  document.body.append(box);
  let hidden = false;
  const tick = () => {
    if (hidden) return;
    const s = shaderFailureLine(); pill.textContent = s; pill.style.display = s ? 'block' : 'none';
    const bench = copied && !benchRunning() ? 'Copied. Paste it in the chat.' : benchStatus();
    // lint-ok raw-colour: ?perf is a diagnostic panel on its own black ground, outside the app's looks
    if (note.textContent !== bench) { note.textContent = bench; note.style.display = bench ? 'block' : 'none'; note.style.background = benchRunning() ? '#8a5a00' : '#1b7f3a'; }
    const full = text(); strip.textContent = perfStrip(full);
    if (open) pre.textContent = full;   // (closed, the long text is not rebuilt: less layout while timings are collected)
  };
  tick();
  clock.every(tick, 500);
}
