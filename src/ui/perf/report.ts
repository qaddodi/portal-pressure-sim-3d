// ?perf's text: pure, so a test can read it. The same text is what Copy puts on the clipboard (paste it into a thread).
import type { SlowFrame } from '../../clock/frame.ts';
import { SLOW_MS, TYPICAL_FRAMES } from '../../clock/frame.ts';
import type { RenderStats } from '../../clock/render-stats.ts';
import type { Span } from '../../boot/spans.ts';
import { bootLines, type BootDigest } from '../../boot/boot-lines.ts';
import type { FrameKindStats, FrameSplit, DriftRow } from '../../clock/frame-split.ts';
import type { LedgerEntry } from '../../clock/ledger.ts';
import { OWN_WORK, STEP_CAP_MS, rowOf } from '../../clock/budget.ts';
import { createdWords, POLL_MS, type GpuMeterStats } from '../../clock/gpu-meter.ts';
import type { SlotStat } from '../../clock/idle.ts';

export interface PerfStats {
  framesDrawn: number; windowFrames: number; p50: number; p95: number; max: number;
  slow: SlowFrame[]; awake: boolean; holds: string[]; stale?: string[];
  boundCpu?: number; boundGpu?: number;
  typical?: [string, number][]; askedBy?: [string, number][];
  ambientFps?: number; figureDraws?: number; domFrames?: number; deferred?: number;
  split?: FrameSplit; drift?: DriftRow[]
}

const joinCounts = (rows: readonly (readonly [string, number])[]): string => rows.map(([k, n]) => `${k} ${n}`).join(' · ');
/** Who asked for the frames drawn since Reset, most first (a frame can have several askers): a figure drawn every frame is found by name, the hidden Lobule's workers included. */
const askersLine = (askedBy?: [string, number][]): string[] =>
  askedBy?.length ? [`who asked for the frames since Reset (frames each was one of the askers of): ${joinCounts(askedBy)}`] : [];
/** The scene's systems that were still moving, in frames since Reset. */
const moversLine = (frames: Readonly<Record<string, number>> | undefined, updates = 0): string[] =>
  frames && Object.keys(frames).length ? [`scene systems that moved, frames since Reset (of ${updates} scene updates): ${joinCounts(Object.entries(frames).sort((x, y) => y[1] - x[1]))}`] : [];

/** Which scene system still asks for frames (a figure that never rests is found by name: the review's D1 was the `disease` system, then the bleed jet inside it). */
const sceneLine = (sc: { moving: readonly string[]; ambientOnly: boolean }, awake: boolean): string => {
  if (sc.moving.length) return `scene still moving: ${sc.moving.join(', ')}${sc.ambientOnly ? ' (ambient only: the flow marks going round, or motion like it)' : ''}`;
  return `scene still moving: nothing${awake ? ' (the frames now are a hold or a one-off ask)' : ''}`;
};
const f1 = (n: number) => n.toFixed(1);
// (frames told apart by who set the pace: an ambient frame's gap is the clock's own choice, so one median of both says nothing about either)
function splitLines(sp: FrameSplit, ambientFps: number | undefined): string[] {
  const row = (name: string, k: FrameKindStats, note: string) => {
    if (k.n === 0) return `  ${name}: none in this window`;
    const work = `${k.n} frames, work median ${f1(k.p50)} ms, p95 ${f1(k.p95)} ms, worst ${f1(k.max)} ms`;
    const rate = k.fps == null ? 'too few in a row to give a rate' : `${f1(k.fps)} fps (frame to frame median ${f1(k.gapP50)} ms, p95 ${f1(k.gapP95)} ms over ${k.gaps} gaps)`;
    const paused = k.paused ? `; ${k.paused} more came after a pause the clock chose, not counted` : '';
    const { figure: f, cards: c } = k.after;
    const after = f.n && c.n ? `; the gap after a figure frame ${f1(f.p50)} ms (${f.n}), after a cards-only frame ${f1(c.p50)} ms (${c.n})` : '';
    return `  ${name}: ${work} · ${rate}${paused}${after}${note}`;
  };
  return [row('moving frames (a hold or a change asked, the display\'s rate)', sp.moving, ''),
    row('idle frames (only flow marks, cells or ripple asked, paced by the clock)', sp.idle, ambientFps ? `, set to ${Math.round(ambientFps)} a second` : '')];
}
// (one line that tells a phone that slowed during the session from one that was slow all along)
function driftLine(rows: readonly DriftRow[] | undefined): string[] {
  if (!rows?.length) return [];
  return [`figure frames through the session (from second: ms from one to the next, how many): ${rows.map((r) => `${r.fromS} s ${f1(r.ms)} (${r.n})`).join(' · ')}`];
}
const SLOW_LISTED = 12, OWN_WORK_MS = 30, OWN_WORK_LISTED = 6;
// (a slow frame that sent textures to the GPU for the first time says how many: the upload is inside the render phase, and nothing else in the line would name it)
const glLine = (g: unknown): string => {
  const r = g as RenderStats | null | undefined;
  if (!r || typeof r.calls !== 'number') return '';
  const sent = r.uploads?.length ? ` (sent: ${r.uploads.join('; ')})` : '';
  // (what the frame before the gap sent: the GPU copies it after that frame, so the wait it costs is this frame's gap, render-stats.ts slowFrameStats)
  const before = (r as { sentBefore?: string[] }).sentBefore;
  const sentBefore = before?.length ? ` · the frame before sent: ${before.join('; ')}` : '';
  return ` · ${r.calls} calls, ${r.triangles} tris${r.newTextures ? ` · ${r.newTextures} new texture${r.newTextures === 1 ? '' : 's'} uploaded` : ''}${sent}${sentBefore}${chipLine(r)}`;
};
// (the chip meter's words on a slow frame, gpu-meter.ts: whether the chip had finished the frame before, what this frame and the one before made on the chip)
const chipLine = (r: RenderStats & { createdBefore?: RenderStats['created'] }): string => {
  const c = r.chipBefore;
  const fence = !c ? '' : c.done ? ` · the chip had finished the frame before in ${f1(c.ms)} ms` : ` · the frame before was still on the chip ${f1(c.ms)} ms after it was sent`;
  const made = createdWords(r.created), before = createdWords(r.createdBefore);
  return `${fence}${made ? ` · made on the chip: ${made}` : ''}${before ? ` · the frame before made on the chip: ${before}` : ''}`;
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
/** What the model gave up on or capped on this patient, as the worker's perfStats says it (an engine pin without the fields says nothing). */
export interface ModelStats { unsettled?: number; settle?: { residual: number } | null; bellyCapped?: number }
const modelLine = (m: ModelStats): string[] => {
  const said = [
    ...(m.unsettled ? [`${plural(m.unsettled, 'settle')} ended still moving${m.settle ? ` (the last one by ${m.settle.residual.toPrecision(2)} mmHg)` : ''}`] : []),
    ...(m.bellyCapped ? [`the ascites was held at its cap in ${plural(m.bellyCapped, 'day step')}`] : []),
  ];
  return said.length ? [`!! model, this patient: ${said.join(' · ')}`] : [];
};
// (the charts' one shared surface: a size that changes often, or many hand-overs a frame, is the cost the time line card paid before 6 Dec)
const chartsLine = (c: { w: number; h: number; resizes: number; charts: number; passes: number }): string =>
  `charts: one surface ${c.w}×${c.h}, made a new size ${plural(c.resizes, 'time')} so far · the last frame drew ${plural(c.charts, 'chart')} in ${plural(c.passes, 'hand-over')}`;

export function perfReport(s: PerfStats, ctx: { ua: string; dpr: number; size: string; look: string; hash: string; shaders?: string; gl?: RenderStats | null; skin?: { rebuilds: number; worstMs: number } | null; scene?: { moving: readonly string[]; ambientOnly: boolean; frames?: Readonly<Record<string, number>>; updates?: number };
  figure?: string; organMap?: { drawn: number; kept: number; unkeyed: number }; organStill?: { drawn: number; laid: number }; spans?: readonly Span[]; boot?: BootDigest;
  /** what a stain switch cost on this device (scene/lobule/stain-timing.ts) */
  stains?: readonly string[];
  /** what a slide change cost the cards, and whether they were built ahead (ui/cards/arrival-timing.ts) */
  cards?: readonly string[];
  /** the charts' shared surface (ui/charts/gl.ts chartSurfaceStats): its size, the times it was made again, the last frame's charts and hand-overs */
  charts?: { w: number; h: number; resizes: number; charts: number; passes: number } | null;
  /** the budget ledger (clock/ledger.ts): frames counted since the lift and Reset, how many broke the own-work cap, and every part that broke its cap */
  ledger?: { counted: number; overOwn: number; rows: readonly LedgerEntry[] } | null;
  /** the chip meter (clock/gpu-meter.ts) */
  chip?: GpuMeterStats | null;
  /** the calibration line (clock/calibrate.ts) */
  calibration?: string;
  model?: ModelStats }): string {
  const lines = [
    `Portal Pressure 3D ?perf · ${ctx.hash}`,
    ...(ctx.shaders ? [`!! ${ctx.shaders} (the device's driver refused a program; those parts are drawn plain; open ?gl for the log)`] : []),
    `${ctx.size} @${ctx.dpr}x · look ${ctx.look}`,
    ...(ctx.figure ? [ctx.figure] : []),
    ctx.ua,
    `frames drawn ${s.framesDrawn} · last ${s.windowFrames}: median ${f1(s.p50)} ms, p95 ${f1(s.p95)} ms, worst ${f1(s.max)} ms · ${s.awake ? 'drawing' : 'idle (nothing drawn)'}`,
    ...(s.split ? splitLines(s.split, s.ambientFps) : []),
    ...driftLine(s.drift),
    s.holds.length ? `asking for frames: ${s.holds.join(', ')}` : 'asking for frames: nobody',
    ...(s.stale?.length ? [`held past the limit, so drawn at the ambient pace (a bug, say which): ${s.stale.join(', ')}`] : []),
    ...askersLine(s.askedBy),
    ...(ctx.scene ? [sceneLine(ctx.scene, s.awake)] : []),
    ...moversLine(ctx.scene?.frames, ctx.scene?.updates),
    ...(ctx.organMap ? [`organ map: drawn ${ctx.organMap.drawn} times, kept for ${ctx.organMap.kept} frames, not keyable ${ctx.organMap.unkeyed}`] : []),
    ...(ctx.organStill ? [`organs' picture: drawn ${ctx.organStill.drawn} times, kept for ${ctx.organStill.laid} frames`] : []),
    ...(s.figureDraws != null ? [`of those, ${s.figureDraws} drew the 3D figure and ${s.domFrames ?? 0} were asked only by cards, menus, charts or instruments (the figure was not redrawn)`] : []),
    ...(s.ambientFps ? [`ambient frames (flow marks, cells, ripple only) run at ${Math.round(s.ambientFps)} a second; ${s.deferred ?? 0} display ticks waited for it since Reset`] : []),
    ...(ctx.gl ? [`renderer, last frame: ${ctx.gl.calls} draw calls · ${ctx.gl.triangles} triangles · ${ctx.gl.lines} lines · ${ctx.gl.programs} programs · ${ctx.gl.geometries} geometries · ${ctx.gl.textures} textures`] : []),
    ...(ctx.charts?.charts ? [chartsLine(ctx.charts)] : []),
    ...(ctx.skin ? [`junction skins: ${ctx.skin.rebuilds} rebuilds so far, worst ${f1(ctx.skin.worstMs)} ms`] : []),
    ...(s.boundCpu || s.boundGpu ? [waitedLine(s, ctx.boot?.longTasks)] : []),
    // (an ordinary frame's work by system and part: a nested name counts inside its owner too, "camera: scene micro" inside "camera: scene")
    ...(s.typical?.length ? [`a typical frame's work (mean of about the last ${TYPICAL_FRAMES}, ms): ${s.typical.map(([k, v]) => `${k} ${f1(v)}`).join(', ')}`] : []),
    ...(ctx.ledger ? ledgerLines(ctx.ledger, s.typical) : []),
    ...(ctx.boot ? stepLines(ctx.boot.slots) : []),
    ...(ctx.chip ? chipLines(ctx.chip) : []),
    ...(ctx.calibration ? [ctx.calibration] : []),
    ...(ctx.model ? modelLine(ctx.model) : []),
    `frames over ${SLOW_MS} ms or after a gap over 50 ms: ${s.slow.length ? '' : 'none'}`,
  ];
  // (the twelve slowest by the longer of work and gap, then the frames whose own work was long that the gaps crowded out: iPhone ?perf at e2e625d7 listed only gaps, and its six long tasks had no frame line)
  const first = s.slow.slice(0, SLOW_LISTED), own = s.slow.slice(SLOW_LISTED).filter((f) => f.ms >= OWN_WORK_MS).sort((a, b) => b.ms - a.ms).slice(0, OWN_WORK_LISTED);
  const lift = ctx.boot?.stamps.lift;
  const line = (f: SlowFrame, ownOnly: boolean): void => {
    const worst = (Object.entries(f.phases) as [string, number][]).sort((a, b) => b[1] - a[1])[0]!;
    // (the costliest systems by name, the scene's own parts with them: "camera: scene 24.0, camera: scene lens 18.0")
    const top = f.top?.length ? ` · spent on ${f.top.map(([k, v]) => `${k} ${f1(v)}`).join(', ')}` : '';
    // (a frame drawn before the cover lifted was under the splash: the first draw's first readings of the patient, vessels and labels, which no one sees)
    const under = lift !== undefined && f.at < lift ? ' · under the splash (before the lift)' : '';
    const head = `  #${f.frame}  work ${f1(f.ms)} ms · gap ${f1(f.gap)} ms · most in ${worst[0]} (${f1(worst[1])} ms)${top}`;
    const tail = `${f.bound ? ` · waited on ${f.bound}` : ''}${ownOnly ? '' : blockIn(f, ctx.boot?.longTasks)}${under}${glLine(f.gl)}`;
    lines.push(`${head} · asked by ${f.tags.join(', ') || '–'}${tail}`);
  };
  for (const f of first) line(f, false);
  if (own.length) { lines.push(`frames with ${OWN_WORK_MS} ms or more of their own work that the longest gaps left off the list above:`); for (const f of own) line(f, true); }
  if (ctx.boot) lines.push(...bootLines(ctx.boot));
  if (ctx.stains?.length) lines.push(...ctx.stains);
  if (ctx.cards?.length) lines.push(...ctx.cards);
  if (ctx.spans?.length) { lines.push('startup spans (ms, at ms since the page began):'); for (const p of ctx.spans.slice(0, 40)) lines.push(`  ${p.name} ${f1(p.ms)} @${p.at}`); }
  return lines.join('\n');
}

/**
 * The budget ledger: every part of a frame that broke its cap since the lift (and Reset), most frames first, with its worst frame (spike plan, 10 Dec, E1). One readout is the whole list,
 * not the forty slowest frames. Then the typical frame's parts over their typical budget.
 */
export function ledgerLines(l: { counted: number; overOwn: number; rows: readonly LedgerEntry[] }, typical?: [string, number][]): string[] {
  if (!l.counted) return ['budget ledger: no frames counted yet (it counts from the lift)'];
  const out = [`budget ledger (phone ms; ${l.counted} frames since the lift or Reset, ${l.overOwn} over the ${OWN_WORK.cap} ms cap on the app's own work):`];
  if (!l.rows.length) out.push('  every part inside its cap');
  for (const e of l.rows) {
    const top = e.worstTop.length ? ` · spent on ${e.worstTop.map(([k, v]) => `${k} ${f1(v)}`).join(', ')}` : '';
    out.push(`  ${e.key} (${e.what}, cap ${e.cap}): ${plural(e.over, 'frame')} over, worst ${f1(e.worst)} ms at #${e.worstFrame} · asked by ${e.worstTags.join(', ') || '–'}${top}`);
  }
  const typ = (typical ?? []).flatMap(([k, v]) => { const r = rowOf(k); return r && v > r.typical ? [`${k} ${f1(v)} (budget ${r.typical})`] : []; });
  if (typ.length) out.push(`  a typical frame over its typical budget: ${typ.join(', ')}`);
  return out;
}

/** Background steps over the step cap, by job and by what the job said it was doing (clock/idle.ts). */
export function stepLines(slots: readonly SlotStat[]): string[] {
  const over = slots.filter((s) => (s.overSteps ?? 0) > 0);
  if (!over.length) return [`background steps over ${STEP_CAP_MS} ms: none`];
  const by = new Map<string, { n: number; what: Map<string, number> }>();
  for (const s of over) {
    const e = by.get(s.tag) ?? { n: 0, what: new Map<string, number>() };
    e.n += s.overSteps ?? 0;
    for (const [w, ms] of Object.entries(s.overBy ?? {})) e.what.set(w, Math.max(ms, e.what.get(w) ?? 0));
    by.set(s.tag, e);
  }
  const out = [`background steps over ${STEP_CAP_MS} ms (a step is one task between two frames):`];
  for (const [tag, e] of [...by].sort((a, b) => b[1].n - a[1].n)) {
    out.push(`  ${tag}: ${plural(e.n, 'step')} over · ${[...e.what].sort((a, b) => b[1] - a[1]).map(([w, ms]) => `${w} ${f1(ms)} ms`).join(', ')}`);
  }
  return out;
}

/** A view that grows slower through the session is a warm phone (or a busier patient); one slow from its first minute is a heavy view. The load is what warms the phone. */
function viewLines(c: GpuMeterStats): string[] {
  const out: string[] = [];
  if (c.views?.length) {
    const rows = c.views.map((v) => `${v.view} ${f1(v.first)} → ${f1(v.latest)} (${plural(v.frames, 'frame')})`);
    out.push(`chip time by view since the lift or Reset (median ms a frame, its first minute → its latest minute): ${rows.join(' · ')}`);
  }
  if (c.load) out.push(`over the last minute: ${f1(c.load.fps)} frames a second drawn, the chip busy with them ${Math.round(c.load.busy * 100)}% of the time`);
  return out;
}

/** Whether looking at the chip slows the page: the meter rests most of the time and the two are set side by side. */
function selfLines({ self }: GpuMeterStats): string[] {
  if (!self) return [];
  const say = (e: { n: number; median: number }) => (e.n ? `${f1(e.median)} ms (${plural(e.n, 'gap')})` : 'none yet');
  return [`does the meter slow the page? frame to frame at the display's rate while it looks ${say(self.on)}, while it rests ${say(self.off)}; `
    + `its own calls took ${f1(self.calls)} ms a looked-at frame`];
}

/** The chip meter: how long the chip took per drawn frame, and what was made on it inside drawn frames (spike plan, 10 Dec, E2 and E3). */
export function chipLines(c: GpuMeterStats): string[] {
  const inside = createdWords(c.inFrames), outside = createdWords(c.outside);
  const made = [`made on the chip inside drawn frames since the lift or Reset: ${inside || 'nothing'}`, ...viewLines(c)];
  if (outside) made.push(`made on the chip outside drawn frames (the background's warmers): ${outside}`);
  if (!c.fenced) return ['the chip: no fence on this context (not WebGL2), so the chip and the compositor are not told apart', ...made];
  const out = [
    `the chip, timed by a fence after each drawn frame (read every ${POLL_MS} ms): ${c.fences} frames, ` +
      `median ${f1(c.median)} ms, p95 ${f1(c.p95)}, worst ${f1(c.worst)}; ${c.never} never signalled`,
  ];
  const { plain, marked } = c.whole;
  if (plain.n > 0 || marked.n > 0) {
    out.push(
      `the chip's whole frame from its first command to its last, median / p95 ms: ${plain.n} plain frames ${f1(plain.median)} / ${f1(plain.p95)}, ` +
        `${marked.n} marked frames ${f1(marked.median)} / ${f1(marked.p95)}`);
    if (c.split.length) out.push(`  by part of the marked frames, median / p95 ms: ${c.split.map((p) => `${p.name} ${f1(p.median)} / ${f1(p.p95)}`).join(' · ')}`);
    const { n, of } = c.together;
    // (a browser that signals a frame's fences in one go, as Safari's does: the first part then holds the whole frame and the parts after it read 0, which is not a wait before the draws)
    const together = n * 5 >= of * 4 ? ' (this browser signals a frame\'s fences together: the parts above cannot place the time, the whole frame is the number)' : '';
    if (of > 0) out.push(`  marked frames whose fences all read signalled in one poll: ${n} of ${of}${together}`);
  }
  return [...out, ...selfLines(c), ...made];
}

/** The one line the compact strip shows while timings are collected: the frame times (the slow-frame list stays in the Detail view). */
export const perfStrip = (full: string): string => full.split('\n').find((l) => l.startsWith('frames drawn')) ?? full.split('\n', 1)[0] ?? '';
