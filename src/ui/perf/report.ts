// ?perf's text: pure, so a test can read it. The same text is what Copy puts on the clipboard (paste it into a thread).
import type { SlowFrame } from '../../clock/frame.ts';
import { SLOW_MS, TYPICAL_FRAMES } from '../../clock/frame.ts';
import type { RenderStats } from '../../clock/render-stats.ts';
import type { Span } from '../../boot/spans.ts';
import { bootLines, type BootDigest } from '../../boot/boot-lines.ts';

export interface PerfStats { framesDrawn: number; windowFrames: number; p50: number; p95: number; max: number; slow: SlowFrame[]; awake: boolean; holds: string[]; boundCpu?: number; boundGpu?: number; typical?: [string, number][]; ambientFps?: number; figureDraws?: number; domFrames?: number; deferred?: number }

/** Which scene system still asks for frames (a figure that never rests is found by name: the review's D1 was the `disease` system, then the bleed jet inside it). */
const sceneLine = (sc: { moving: readonly string[]; ambientOnly: boolean }, awake: boolean): string => {
  if (sc.moving.length) return `scene still moving: ${sc.moving.join(', ')}${sc.ambientOnly ? ' (ambient only: the flow marks going round)' : ''}`;
  return `scene still moving: nothing${awake ? ' (the frames now are a hold or a one-off ask)' : ''}`;
};
const f1 = (n: number) => n.toFixed(1);
// (a slow frame that sent textures to the GPU for the first time says how many: the upload is inside the render phase, and nothing else in the line would name it)
const glLine = (g: unknown): string => {
  const r = g as RenderStats | null | undefined;
  if (!r || typeof r.calls !== 'number') return '';
  const sent = r.uploads?.length ? ` (sent: ${r.uploads.join('; ')})` : '';
  // (what the frame before the gap sent: the GPU copies it after that frame, so the wait it costs is this frame's gap, render-stats.ts slowFrameStats)
  const before = (r as { sentBefore?: string[] }).sentBefore;
  const sentBefore = before?.length ? ` · the frame before sent: ${before.join('; ')}` : '';
  return ` · ${r.calls} calls, ${r.triangles} tris${r.newTextures ? ` · ${r.newTextures} new texture${r.newTextures === 1 ? '' : 's'} uploaded` : ''}${sent}${sentBefore}`;
};

type Blocks = { measured: boolean; rows: readonly { at: number; ms: number; what: string }[] } | undefined;
/** The main-thread blocks (the page's 4 ms timer, clock/blocks.ts) that overlap a slow frame's gap, in real ms. */
const blocksIn = (f: SlowFrame, lt: Blocks): { at: number; ms: number; what: string }[] =>
  f.real && lt?.measured ? lt.rows.filter((b) => b.what !== 'background' && b.at < f.real!.at && b.at + b.ms > f.real!.at - f.real!.gap) : [];
/** Background time (the page hidden, its timers slowed) that overlaps a gap. */
const awayIn = (f: SlowFrame, lt: Blocks): number =>
  f.real && lt?.measured ? lt.rows.filter((b) => b.what === 'background' && b.at < f.real!.at && b.at + b.ms > f.real!.at - f.real!.gap).reduce((a, b) => a + b.ms, 0) : 0;
/** What a long gap held: a block over 50 ms names the page; none, with the timer on, leaves the GPU or compositor. Nothing is said where the timer is off. */
const blockIn = (f: SlowFrame, lt: Blocks): string => {
  if (!lt?.measured || !f.real || f.gap <= 50) return '';
  const b = blocksIn(f, lt), away = awayIn(f, lt);
  if (away && !b.length) return ` · the page was in the background for ${away} ms of this gap (its timers are slowed then; not the app's work)`;
  return b.length ? ` · the main thread was held ${b.map((x) => `${x.ms} ms during ${x.what}`).join('; ')}` : ' · no main-thread block over 50 ms in this gap';
};
/** The summary line: the counts, and how many of the listed gaps the page's own thread explains (the rest are the GPU or the compositor). */
const waitedLine = (s: PerfStats, lt: Blocks): string => {
  const head = `slow frames waited on: scripts ${s.boundCpu ?? 0}, GPU or compositor ${s.boundGpu ?? 0}`;
  if (!lt?.measured) return `${head} (a long gap after short work is the GPU, the glass blur or main-thread work outside the frame; the block timer is off here, so they are not told apart: turn on Settings > Diagnostics > Show frame breakdown first)`;
  const gaps = s.slow.filter((f) => f.gap > 50 && f.bound === 'gpu/compositor'), held = gaps.filter((f) => blocksIn(f, lt).length > 0).length;
  const away = gaps.filter((f) => !blocksIn(f, lt).length && awayIn(f, lt) > 0).length;
  const bg = away ? `; ${away} of those were the page in the background` : '';
  return `${head} (of the ${gaps.length} listed gaps filed under it, ${held} held the main thread over 50 ms, named on their lines, and ${gaps.length - held} did not${bg})`;
};

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
// (the charts' one shared surface: a size that changes often, or many hand-overs a frame, is the cost the time line card paid before 6 Dec)
const chartsLine = (c: { w: number; h: number; resizes: number; charts: number; passes: number }): string =>
  `charts: one surface ${c.w}×${c.h}, made a new size ${plural(c.resizes, 'time')} so far · the last frame drew ${plural(c.charts, 'chart')} in ${plural(c.passes, 'hand-over')}`;

export function perfReport(s: PerfStats, ctx: { ua: string; dpr: number; size: string; look: string; hash: string; shaders?: string; gl?: RenderStats | null; skin?: { rebuilds: number; worstMs: number } | null; scene?: { moving: readonly string[]; ambientOnly: boolean };
  figure?: string; organMap?: { drawn: number; kept: number; unkeyed: number }; spans?: readonly Span[]; boot?: BootDigest;
  /** what a stain switch cost on this device (scene/lobule/stain-timing.ts) */
  stains?: readonly string[];
  /** the charts' shared surface (ui/charts/gl.ts chartSurfaceStats): its size, the times it was made again, the last frame's charts and hand-overs */
  charts?: { w: number; h: number; resizes: number; charts: number; passes: number } | null }): string {
  const lines = [
    `Portal Pressure 3D ?perf · ${ctx.hash}`,
    ...(ctx.shaders ? [`!! ${ctx.shaders} (the device's driver refused a program; those parts are drawn plain; open ?gl for the log)`] : []),
    `${ctx.size} @${ctx.dpr}x · look ${ctx.look}`,
    ...(ctx.figure ? [ctx.figure] : []),
    ctx.ua,
    `frames drawn ${s.framesDrawn} · last ${s.windowFrames}: median ${f1(s.p50)} ms, p95 ${f1(s.p95)} ms, worst ${f1(s.max)} ms · ${s.awake ? 'drawing' : 'idle (nothing drawn)'}`,
    s.holds.length ? `asking for frames: ${s.holds.join(', ')}` : 'asking for frames: nobody',
    ...(ctx.scene ? [sceneLine(ctx.scene, s.awake)] : []),
    ...(ctx.organMap ? [`organ map: drawn ${ctx.organMap.drawn} times, kept for ${ctx.organMap.kept} frames, not keyable ${ctx.organMap.unkeyed}`] : []),
    ...(s.figureDraws != null ? [`of those, ${s.figureDraws} drew the 3D figure and ${s.domFrames ?? 0} were asked only by cards, menus, charts or instruments (the figure was not redrawn)`] : []),
    ...(s.ambientFps ? [`ambient frames (flow marks, cells, ripple only) run at ${Math.round(s.ambientFps)} a second; ${s.deferred ?? 0} display ticks waited for it since Reset`] : []),
    ...(ctx.gl ? [`renderer, last frame: ${ctx.gl.calls} draw calls · ${ctx.gl.triangles} triangles · ${ctx.gl.lines} lines · ${ctx.gl.programs} programs · ${ctx.gl.geometries} geometries · ${ctx.gl.textures} textures`] : []),
    ...(ctx.charts?.charts ? [chartsLine(ctx.charts)] : []),
    ...(ctx.skin ? [`junction skins: ${ctx.skin.rebuilds} rebuilds so far, worst ${f1(ctx.skin.worstMs)} ms`] : []),
    ...(s.boundCpu || s.boundGpu ? [waitedLine(s, ctx.boot?.longTasks)] : []),
    // (an ordinary frame's work by system and part: a nested name counts inside its owner too, "camera: scene micro" inside "camera: scene")
    ...(s.typical?.length ? [`a typical frame's work (mean of about the last ${TYPICAL_FRAMES}, ms): ${s.typical.map(([k, v]) => `${k} ${f1(v)}`).join(', ')}`] : []),
    `frames over ${SLOW_MS} ms or after a gap over 50 ms: ${s.slow.length ? '' : 'none'}`,
  ];
  for (const f of s.slow.slice(0, 12)) {
    const worst = (Object.entries(f.phases) as [string, number][]).sort((a, b) => b[1] - a[1])[0]!;
    // (the costliest systems by name, the scene's own parts with them: "camera: scene 24.0, camera: scene lens 18.0")
    const top = f.top?.length ? ` · spent on ${f.top.map(([k, v]) => `${k} ${f1(v)}`).join(', ')}` : '';
    lines.push(`  #${f.frame}  work ${f1(f.ms)} ms · gap ${f1(f.gap)} ms · most in ${worst[0]} (${f1(worst[1])} ms)${top} · asked by ${f.tags.join(', ') || '–'}${f.bound ? ` · waited on ${f.bound}` : ''}${blockIn(f, ctx.boot?.longTasks)}${glLine(f.gl)}`);
  }
  if (ctx.boot) lines.push(...bootLines(ctx.boot));
  if (ctx.stains?.length) lines.push(...ctx.stains);
  if (ctx.spans?.length) { lines.push('startup spans (ms, at ms since the page began):'); for (const p of ctx.spans.slice(0, 40)) lines.push(`  ${p.name} ${f1(p.ms)} @${p.at}`); }
  return lines.join('\n');
}

/** The one line the compact strip shows while timings are collected: the frame times (the slow-frame list stays in the Detail view). */
export const perfStrip = (full: string): string => full.split('\n').find((l) => l.startsWith('frames drawn')) ?? full.split('\n', 1)[0] ?? '';
